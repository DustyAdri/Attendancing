/**
 * Events.gs - reads the Events tab and the form answers,
 * prepares an event and updates statuses.
 */

/** Reads one row of the Events tab into an object. */
function readEvent_(sheet, row) {
  var width = sheet.getLastColumn();
  var headers = sheet.getRange(1, 1, 1, width).getDisplayValues()[0];
  var range = sheet.getRange(row, 1, 1, width);
  var shown = range.getDisplayValues()[0];
  var raw = range.getValues()[0];
  var tz = sheet.getParent().getSpreadsheetTimeZone();
  var event = { sheet: sheet, row: row, headers: headers };

  headers.forEach(function (name, i) { event[name] = String(shown[i]).trim(); });

  function day(name) {
    var value = raw[headers.indexOf(name)];
    return value instanceof Date ? Utilities.formatDate(value, tz, 'yyyy-MM-dd') : '';
  }
  event.start = day('Date');
  event.end = day('End Date') || event.start;

  function longDate(iso) {
    return Utilities.formatDate(Utilities.parseDate(iso, tz, 'yyyy-MM-dd'), tz, 'MMMM d, yyyy');
  }
  event['Date text'] = !event.start ? ''
    : event.end !== event.start ? longDate(event.start) + ' to ' + longDate(event.end)
    : longDate(event.start);
  return event;
}

function writeCell_(event, name, value) {
  event.sheet.getRange(event.row, event.headers.indexOf(name) + 1).setValue(value);
  event[name] = value;
}

function selectedEvent_() {
  var sheet = SpreadsheetApp.getActiveSheet();
  var row = sheet.getActiveRange().getRow();
  if (sheet.getName() !== 'Events' || row < 2) {
    throw new Error('Open the Events tab and click a cell in the row of your event.');
  }
  var event = readEvent_(sheet, row);
  if (!event['Event Title']) throw new Error('That row has no Event Title.');
  return event;
}

function schoolDays_() {
  var ss = SpreadsheetApp.getActiveSpreadsheet();
  var tz = ss.getSpreadsheetTimeZone();
  return ss.getSheetByName('School Days').getDataRange().getValues().slice(1)
    .filter(function (r) { return r[0] instanceof Date; })
    .map(function (r) { return Utilities.formatDate(r[0], tz, 'yyyy-MM-dd'); })
    .sort();
}

function getForm_() {
  var id = idFromLink_(settingValue_('Form link'));
  if (!id) throw new Error('No form yet. Run "1. Set up" first.');
  return FormApp.openById(id);
}

/** Gives the event an ID if it has none. */
function ensureId_(event) {
  if (event['Event ID']) return;
  var idColumn = event.headers.indexOf('Event ID') + 1;
  var used = event.sheet.getRange(1, idColumn, event.sheet.getLastRow(), 1).getDisplayValues();
  var highest = used.reduce(function (max, r) {
    var match = r[0].match(/^E(\d+)$/);
    return match ? Math.max(max, Number(match[1])) : max;
  }, 0);
  writeCell_(event, 'Event ID', 'E' + ('00' + (highest + 1)).slice(-3));
}

/** The event's Drive folder: "Activity Approvals / Month Year - Name". */
function eventFolder_(event) {
  var savedId = idFromLink_(event['Folder Link']);
  if (savedId) return DriveApp.getFolderById(savedId);
  if (!event.start) throw new Error('Type the event Date first.');

  var main = DriveApp.getFolderById(idFromLink_(settingValue_('Main folder link')));
  var tz = event.sheet.getParent().getSpreadsheetTimeZone();
  var month = Utilities.formatDate(
    Utilities.parseDate(event.start, tz, 'yyyy-MM-dd'), tz, 'MMMM yyyy');
  var name = month + ' - ' + event['Event Title'];
  var found = main.getFoldersByName(name);
  var folder = found.hasNext() ? found.next() : main.createFolder(name);
  writeCell_(event, 'Folder Link', folder.getUrl());
  return folder;
}

/** A form link with the Event ID and objectives already typed in. */
function prefilledLink_(event) {
  var form = getForm_();
  var values = {};
  values[Q.id] = event['Event ID'];
  for (var i = 1; i <= MAX_OBJECTIVES; i++) {
    if (event['Objective ' + i]) values[Q.objective(i)] = event['Objective ' + i];
  }
  var response = form.createResponse();
  form.getItems().forEach(function (item) {
    var value = values[item.getTitle()];
    if (!value) return;
    var typed = item.getType() === FormApp.ItemType.TEXT
      ? item.asTextItem() : item.asParagraphTextItem();
    response.withItemResponse(typed.createResponse(value));
  });
  return response.toPrefilledUrl();
}

function prepareSelectedEvent() {
  var event = selectedEvent_();
  ensureId_(event);
  eventFolder_(event);
  writeCell_(event, 'Due Date', dueDate(event.end, schoolDays_()) || 'No calendar for this date');
  var link = prefilledLink_(event);
  writeCell_(event, 'Form Link', link);
  refreshStatus_(event, allAnswers_(), schoolDays_());
  SpreadsheetApp.getUi().alert('Ready.\n\nDue date: ' + event['Due Date'] +
    '\n\nSend the link in the "Form Link" column to ' +
    (event['Project Head'] || 'the project head') + '.');
}

/**
 * All form answers, grouped by Event ID. If a head sends the form again,
 * the newest non-empty answer of each question wins.
 */
function allAnswers_() {
  var byEvent = {};
  getForm_().getResponses().forEach(function (response) { // oldest first
    var given = {};
    response.getItemResponses().forEach(function (itemResponse) {
      var value = itemResponse.getResponse();
      if (value === null || value === undefined || String(value).trim() === '') return;
      given[itemResponse.getItem().getTitle()] = value;
    });
    var id = String(given[Q.id] || '').trim().toUpperCase();
    if (!id) return;
    var merged = byEvent[id] || (byEvent[id] = { photos: [], met: [] });

    ['actual', 'summary', 'outcomes', 'challenges', 'comments', 'rating', 'learning',
      'contribution', 'income', 'expenses'].forEach(function (key) {
      if (given[Q[key]] !== undefined) merged[key] = given[Q[key]];
    });
    for (var i = 1; i <= MAX_OBJECTIVES; i++) {
      if (given[Q.met(i)] !== undefined) merged.met[i - 1] = given[Q.met(i)];
    }
    [].concat(given[Q.photos] || []).forEach(function (fileId) {
      if (merged.photos.indexOf(fileId) === -1) merged.photos.push(fileId);
    });
  });
  return byEvent;
}

/** Writes Due Date, Status and Missing Items for one event. */
function refreshStatus_(event, answers, schoolDays) {
  var given = answers[event['Event ID'].toUpperCase()];
  var due = dueDate(event.end, schoolDays);
  var report = buildReport(event, given || { photos: [], met: [] },
    given ? given.photos.length : 0);
  var tz = event.sheet.getParent().getSpreadsheetTimeZone();

  writeCell_(event, 'Due Date', due || 'No calendar for this date');
  writeCell_(event, 'Status', eventStatus({
    submitted: !!event['Submitted On'],
    hasResponse: !!given,
    missingCount: report.missingList.length,
    due: due,
    today: Utilities.formatDate(new Date(), tz, 'yyyy-MM-dd')
  }));
  writeCell_(event, 'Missing Items', given ? report.missingList.join('; ') : 'No form answer yet');
}

function updateAllStatus() {
  var sheet = SpreadsheetApp.getActiveSpreadsheet().getSheetByName('Events');
  var answers = allAnswers_();
  var days = schoolDays_();
  for (var row = 2; row <= sheet.getLastRow(); row++) {
    var event = readEvent_(sheet, row);
    if (!event['Event Title'] || !event['Event ID']) continue;
    refreshStatus_(event, answers, days);
  }
  SpreadsheetApp.getActiveSpreadsheet().toast('Status updated.');
}
