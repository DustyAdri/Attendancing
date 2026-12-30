// Fills the activity forms of one event, using the templates in the Settings tab.
// Forms without a template here are only listed as "still to do".

var FORM_TEMPLATES = {
  Approval: { setting: 'Approval Form template link', name: 'Activity Approval Form' },
  AF1: { setting: 'AF1 template link', name: 'AF1 Project Proposal' }
};

function makeActivityForms() {
  var event = selectedEvent_();
  if (!event['Campus']) {
    throw new Error('Choose In-campus or Off-campus in the Campus column first.');
  }
  if (!event.start) throw new Error('Type the event Date first.');
  if (event.headers.indexOf('Activity Missing') === -1) {
    throw new Error('Run "1. Set up" again. It adds the new column.');
  }
  ensureId_(event);

  var answers = requestAnswers_(event['Request ID']);
  var needs = requirements({
    offCampus: event['Campus'] === 'Off-campus',
    types: splitTypes(event['Activity Types']),
    hasSpeaker: answers.speaker === 'Yes'
  });
  // Check every template before creating anything.
  var toFill = needs.forms.filter(function (f) { return FORM_TEMPLATES[f]; })
    .map(function (f) {
      return { form: FORM_TEMPLATES[f], template: formTemplate_(FORM_TEMPLATES[f].setting) };
    });
  var later = needs.forms.filter(function (f) { return !FORM_TEMPLATES[f]; });

  var folder = eventFolder_(event);
  var built = buildActivity(event, answers, needs);
  toFill.forEach(function (item) {
    fillForm_(item.form.name, item.template, folder, event, built);
  });

  writeCell_(event, 'Activity Missing', built.missingList.join('; '));
  writeFilingDeadline_(event, schoolDays_());

  var message = 'Saved in the event folder:\n- ' +
    toFill.map(function (item) { return item.form.name; }).join('\n- ') +
    '\n\nFile by: ' + event['Filing Deadline'];
  if (later.length) message += '\n\nNot filled by the script yet: ' + later.join(', ');
  if (needs.attach.length) message += '\n\nAttach by hand: ' + needs.attach.join(', ');
  message += built.missingList.length
    ? '\n\nMISSING:\n- ' + built.missingList.join('\n- ')
    : '\n\nNothing is missing. Please read the forms before printing.';
  SpreadsheetApp.getUi().alert(message);
}

/** The request form answers of one row. A later answer replaces an earlier one. */
function requestAnswers_(requestIds) {
  var ids = String(requestIds || '').split(/\s+/).filter(function (id) { return id; });
  var merged = {};
  if (!ids.length) return merged;
  requestResponses_().forEach(function (response) {
    if (ids.indexOf(response.id) === -1) return;
    Object.keys(response.answers).forEach(function (key) {
      merged[key] = response.answers[key];
    });
  });
  return merged;
}

function formTemplate_(setting) {
  var id = idFromLink_(settingValue_(setting));
  if (!id) throw new Error('Paste the "' + setting + '" in the Settings tab.');
  var file = DriveApp.getFileById(id);
  if (file.getMimeType() !== MimeType.GOOGLE_DOCS) {
    throw new Error('"' + setting + '" is still a Word file. Open it, then File > Save as Google Docs.');
  }
  return file;
}

function fillForm_(name, template, folder, event, built) {
  var prefix = name + ' - ' + event['Event Title'] + ' (';
  var stamp = Utilities.formatDate(new Date(), TIME_ZONE, 'yyyy-MM-dd HHmm');
  var copy = template.makeCopy(prefix + stamp + ')', folder);
  var doc = DocumentApp.openById(copy.getId());
  var body = doc.getBody();

  if (body.findText('\\{\\{PG_TIME\\}\\}')) {
    fillDayBlocks_(body, ['PG_TIME', 'PG_ACT', 'PG_DESC', 'PG_WHO'], built.program);
  }
  if (body.findText('\\{\\{B_CAT\\}\\}')) fillRows_(body, ['B_CAT', 'B_COST'], built.budget);
  Object.keys(built.text).forEach(function (token) {
    replaceToken_(body, token, built.text[token]);
  });
  highlightMissing_(body);
  doc.saveAndClose();

  // Keep only the newest copy. After the event is submitted, keep them all.
  if (event['Submitted On']) return;
  var files = folder.getFiles();
  while (files.hasNext()) {
    var file = files.next();
    if (file.getName().indexOf(prefix) === 0 && file.getId() !== copy.getId()) {
      trashFile_(file.getId());
    }
  }
}

/**
 * A program table is a "DAY n" row, a heading row and one empty entry row.
 * This repeats the three for each day, with one entry row per item.
 */
function fillDayBlocks_(body, tokens, days) {
  var row = body.findText('\\{\\{' + tokens[0] + '\\}\\}').getElement();
  while (row.getType() !== DocumentApp.ElementType.TABLE_ROW) row = row.getParent();
  var table = row.asTableRow().getParentTable();
  var first = table.getChildIndex(row) - 2;
  var dayRow = table.getRow(first);
  var headingRow = table.getRow(first + 1);
  var entryRow = table.getRow(first + 2);
  var at = first + 3;

  days.forEach(function (day) {
    replaceToken_(table.insertTableRow(at++, dayRow.copy()), 'DAY', day.day);
    table.insertTableRow(at++, headingRow.copy());
    day.rows.forEach(function (values) {
      var line = table.insertTableRow(at++, entryRow.copy());
      tokens.forEach(function (token, c) { replaceToken_(line, token, values[c]); });
    });
  });
  for (var i = 0; i < 3; i++) table.removeRow(first);
}
