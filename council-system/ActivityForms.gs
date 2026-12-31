// Fills the activity forms of one event, using the templates in the Settings tab.

var FORM_TEMPLATES = {
  Approval: { setting: 'Approval Form template link', name: 'Activity Approval Form' },
  AF1: { setting: 'AF1 template link', name: 'AF1 Project Proposal' },
  AF2: { setting: 'AF2 template link', name: 'AF2 Speaker Profile' },
  AF3: { setting: 'AF3 template link', name: 'AF3 List of Participants' },
  AF4: { setting: 'AF4 template link', name: 'AF4 Parents Permit' },
  AF5: { setting: 'AF5 template link', name: 'AF5 Adviser Commitment' },
  AF6: { setting: 'AF6 template link', name: 'AF6 Event Itinerary' },
  AF7: { setting: 'AF7 template link', name: 'AF7 Risk Assessment' },
  AF8: { setting: 'AF8 template link', name: 'AF8 Certificate of Compliance' }
};

function makeActivityForms() {
  var event = selectedEvent_();
  if (!event['Campus']) {
    throw new Error('Choose In-campus or Off-campus in the Campus column first.');
  }
  if (!event.start) throw new Error('Type the event Date first.');
  if (event.headers.indexOf('Permit Link') === -1) {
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
  var toFill = needs.forms.map(function (f) {
    return { form: FORM_TEMPLATES[f], template: formTemplate_(FORM_TEMPLATES[f].setting) };
  });

  var folder = eventFolder_(event);
  var needsPermits = needs.forms.indexOf('AF4') !== -1;
  var permitProblems = [];
  if (needsPermits) {
    writePermitLink_(event);
    var permits = collectPermits_(event, folder);
    answers.permits = permits.names;
    permitProblems = permits.problems.concat(
      makePermitDocument_(event, folder, permits.files, answers.participants));
  }
  var built = buildActivity(event, answers, needs);
  built.missingList = built.missingList.concat(permitProblems);
  toFill.forEach(function (item) {
    fillForm_(item.form.name, item.template, folder, event, built);
  });

  writeCell_(event, 'Activity Missing', built.missingList.join('; '));
  writeFilingDeadline_(event, schoolDays_());

  var message = 'Saved in the event folder:\n- ' +
    toFill.map(function (item) { return item.form.name; }).join('\n- ') +
    '\n\nFile by: ' + event['Filing Deadline'];
  if (needs.forms.indexOf('AF2') !== -1) {
    message += '\n\nInsert the speaker\'s photo into AF2 by hand.';
  }
  if (needsPermits) {
    message += '\n\nSend students the link in the "Permit Link" column, with the blank AF4.';
  }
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
  if (body.findText('\\{\\{PIC_NAME\\}\\}')) {
    fillRows_(body, ['PIC_NAME', 'PIC_ROLE', 'PIC_NUM'], built.persons);
  }
  Object.keys(built.text).forEach(function (token) {
    replaceToken_(body, token, built.text[token]);
  });
  highlightMissing_(body);
  doc.saveAndClose();

  // Keep only the newest copy. After the event is submitted, keep them all.
  if (!event['Submitted On']) trashOlder_(folder, prefix, copy.getId());
}

/** Moves to the Trash the files whose name starts with prefix, except keepId. */
function trashOlder_(folder, prefix, keepId) {
  var files = folder.getFiles();
  while (files.hasNext()) {
    var file = files.next();
    if (file.getName().indexOf(prefix) === 0 && file.getId() !== keepId) {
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
    var heading = table.insertTableRow(at++, dayRow.copy());
    replaceToken_(heading, 'DAY', day.day);
    replaceToken_(heading, 'DAY_DATE', day.date);
    table.insertTableRow(at++, headingRow.copy());
    day.rows.forEach(function (values) {
      var line = table.insertTableRow(at++, entryRow.copy());
      tokens.forEach(function (token, c) { replaceToken_(line, token, values[c]); });
    });
  });
  for (var i = 0; i < 3; i++) table.removeRow(first);
}
