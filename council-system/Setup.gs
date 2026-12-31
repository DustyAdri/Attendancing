var TIME_ZONE = 'Asia/Manila';

var TYPED_COLUMNS = ['Event ID', 'Activity Code', 'Event Title', 'Nature of Activity',
  'Project Head', 'Contact No', 'Date', 'End Date', 'Start Time', 'End Time', 'Venue',
  'Participants', 'Objective 1', 'Objective 2', 'Objective 3', 'Objective 4', 'Objective 5',
  'Campus', 'Activity Types', 'Submitted On'];
var AUTO_COLUMNS = ['Due Date', 'Status', 'Missing Items', 'Form Link', 'Folder Link', 'Report Link',
  'Filing Deadline', 'Request ID', 'Activity Missing',
  'Permit Link'];

// Question titles. The script finds answers by these titles, so do not rename them.
var Q = {
  id: 'Event ID',
  name: 'Your name',
  objective: function (i) { return 'Objective ' + i + ' (already filled in)'; },
  met: function (i) { return 'How was objective ' + i + ' met?'; },
  actual: 'Actual number of participants',
  summary: 'What happened?',
  outcomes: 'Significant outcomes and achievements (one per line)',
  challenges: 'Challenges and recommendations (one per line: challenge | recommendation)',
  comments: 'Other comments and recommendations (one per line)',
  rating: 'General rating of the activity',
  learning: 'What was your greatest learning from this project?',
  contribution: 'How did this activity contribute to the holistic development of the participants ' +
    'and help in realizing the Carolinian vision and mission?',
  income: 'Income (one per line: source | description | amount) - or NONE',
  expenses: 'Expenses (one per line: receipt no. | item | description | amount) - or NONE'
};

function onOpen() {
  SpreadsheetApp.getUi().createMenu('CISCO')
    .addItem('1. Set up (first time only)', 'setUp')
    .addSeparator()
    .addItem('2. Prepare the selected event', 'prepareSelectedEvent')
    .addItem('3. Make report for the selected event', 'makeReportForSelectedEvent')
    .addItem('4. Update status of all events', 'updateAllStatus')
    .addSeparator()
    .addItem('5. Get new activity requests', 'importRequests')
    .addItem('6. Make activity forms for the selected event', 'makeActivityForms')
    .addItem('7. Check parents permits of the selected event', 'checkPermits')
    .addSeparator()
    .addItem('Add a fake test event', 'addTestEvent')
    .addToUi();
}

function setUp() {
  var ss = SpreadsheetApp.getActiveSpreadsheet();
  ss.setSpreadsheetTimeZone(TIME_ZONE);
  setUpEventsTab_(ss);
  setUpSchoolDaysTab_(ss);
  var settings = setUpSettingsTab_(ss);
  setUpTrackerTabs_(ss);

  if (!settingValue_('Main folder link')) {
    var folder = DriveApp.createFolder('Activity Approvals');
    settings.getRange('B2').setValue(folder.getUrl());
  }
  if (!settingValue_('Form link')) {
    var form = createForm_();
    form.setDestination(FormApp.DestinationType.SPREADSHEET, ss.getId());
    settings.getRange('B3').setValue(form.getEditUrl());
  }
  if (!settingValue_(REQUEST_FORM_SETTING)) {
    var requestForm = createRequestForm_();
    requestForm.setDestination(FormApp.DestinationType.SPREADSHEET, ss.getId());
    setSetting_(settings, REQUEST_FORM_SETTING, requestForm.getEditUrl());
  } else {
    var existing = FormApp.openById(idFromLink_(settingValue_(REQUEST_FORM_SETTING)));
    addSecretaryQuestion_(existing);
    addVenueContactQuestion_(existing);
  }
  if (!settingValue_(PERMIT_FORM_SETTING)) {
    var permitForm = createPermitForm_();
    permitForm.setDestination(FormApp.DestinationType.SPREADSHEET, ss.getId());
    setSetting_(settings, PERMIT_FORM_SETTING, permitForm.getEditUrl());
  }
  Object.keys(FORM_TEMPLATES).forEach(function (form) {
    var name = FORM_TEMPLATES[form].setting;
    if (!settingValue_(name)) setSetting_(settings, name, '');
  });
  nameResponseTabs_(ss);
  SpreadsheetApp.getUi().alert('Set up is done.\n\nIf this is the first time, still to do by hand:\n' +
    '1. Add the "Photos" file upload question to the report form.\n' +
    '   Do the same on the permit form, with a question named "Signed permit".\n' +
    '2. Upload the templates and paste their links in the Settings tab.\n\n' +
    'See HANDOVER.md.');
}

function setSetting_(sheet, name, value) {
  var names = sheet.getDataRange().getDisplayValues().map(function (r) { return r[0]; });
  var row = names.indexOf(name) + 1 || names.length + 1;
  sheet.getRange(row, 1, 1, 2).setValues([[name, value]]);
}

/** For a Sheet set up earlier: new columns go at the end. Columns are found by name. */
function addMissingColumns_(sheet) {
  var headers = sheet.getRange(1, 1, 1, sheet.getLastColumn()).getDisplayValues()[0];
  TYPED_COLUMNS.concat(AUTO_COLUMNS).forEach(function (name) {
    if (headers.indexOf(name) !== -1) return;
    var column = headers.push(name);
    if (column > sheet.getMaxColumns()) sheet.insertColumnAfter(sheet.getMaxColumns());
    sheet.getRange(2, column, sheet.getMaxRows() - 1, 1).clearDataValidations().setNumberFormat('@');
    sheet.getRange(1, column).setValue(name).setFontWeight('bold').setWrap(true)
      .setBackground(AUTO_COLUMNS.indexOf(name) === -1 ? '#cfe2f3' : '#d9d9d9');
  });
}

function setUpEventsTab_(ss) {
  var existing = ss.getSheetByName('Events');
  if (existing) {
    addMissingColumns_(existing);
    return pinDeadline_(existing);
  }
  var sheet = ss.insertSheet('Events', 0);
  var headers = TYPED_COLUMNS.concat(AUTO_COLUMNS);
  if (headers.length > sheet.getMaxColumns()) {
    sheet.insertColumnsAfter(sheet.getMaxColumns(), headers.length - sheet.getMaxColumns());
  }
  sheet.getRange(1, 1, 1, headers.length).setValues([headers])
    .setFontWeight('bold').setBackground('#cfe2f3').setWrap(true);
  sheet.getRange(1, TYPED_COLUMNS.length + 1, 1, AUTO_COLUMNS.length).setBackground('#d9d9d9');
  sheet.setFrozenRows(1);

  var rows = sheet.getMaxRows() - 1;
  function column(name) { return sheet.getRange(2, headers.indexOf(name) + 1, rows, 1); }
  // Plain text keeps phone numbers, codes and times exactly as typed.
  ['Event ID', 'Activity Code', 'Contact No', 'Start Time', 'End Time'].forEach(function (name) {
    column(name).setNumberFormat('@');
  });
  var dateRule = SpreadsheetApp.newDataValidation().requireDate().setAllowInvalid(false).build();
  ['Date', 'End Date', 'Submitted On'].forEach(function (name) {
    column(name).setDataValidation(dateRule).setNumberFormat('yyyy-mm-dd');
  });
  ['Due Date', 'Activity Types', 'Filing Deadline', 'Request ID'].forEach(function (name) {
    column(name).setNumberFormat('@');
  });
  column('Campus').setDataValidation(SpreadsheetApp.newDataValidation()
    .requireValueInList(['In-campus', 'Off-campus'], true).build());
  column('Nature of Activity').setDataValidation(
    SpreadsheetApp.newDataValidation().requireValueInList(NATURES, true).build());
  pinDeadline_(sheet);
}

/** Puts Filing Deadline after Event Title, frozen, so it stays in view. */
function pinDeadline_(sheet) {
  var headers = sheet.getRange(1, 1, 1, sheet.getLastColumn()).getDisplayValues()[0];
  var from = headers.indexOf('Filing Deadline') + 1;
  var to = headers.indexOf('Event Title') + 2;
  sheet.setFrozenColumns(0);
  if (from && from !== to) sheet.moveColumns(sheet.getRange(1, from), to);
  sheet.setFrozenColumns(to);
}

function setUpSettingsTab_(ss) {
  var sheet = ss.getSheetByName('Settings');
  if (sheet) return sheet;
  sheet = ss.insertSheet('Settings');
  sheet.getRange('A1:B4').setValues([
    ['Setting', 'Value'],
    ['Main folder link', ''],
    ['Form link', ''],
    ['Report template link', '']
  ]);
  sheet.getRange('A1:B1').setFontWeight('bold');
  sheet.setColumnWidth(1, 180);
  sheet.setColumnWidth(2, 520);
  return sheet;
}

function settingValue_(name) {
  var sheet = SpreadsheetApp.getActiveSpreadsheet().getSheetByName('Settings');
  if (!sheet) return '';
  var rows = sheet.getDataRange().getDisplayValues();
  for (var i = 1; i < rows.length; i++) {
    if (rows[i][0] === name) return rows[i][1].trim();
  }
  return '';
}

function idFromLink_(link) {
  var match = String(link).match(/[-\w]{25,}/);
  return match ? match[0] : '';
}

function createForm_() {
  var form = FormApp.create('CISCO Post-Activity Report');
  form.setDescription('Fill this after your event. Write only what really happened. ' +
    'If you do not know something yet, leave it blank.');

  form.addTextItem().setTitle(Q.id).setRequired(true)
    .setHelpText('Already filled in by the link you received. Do not change it.');
  form.addTextItem().setTitle(Q.name).setRequired(true)
    .setHelpText('Type the Secretary\'s name. It is printed above the Secretary signature line.');
  for (var i = 1; i <= MAX_OBJECTIVES; i++) {
    form.addParagraphTextItem().setTitle(Q.objective(i))
      .setHelpText('If this box is empty, skip it and the next question.');
    form.addParagraphTextItem().setTitle(Q.met(i));
  }
  form.addTextItem().setTitle(Q.actual).setValidation(
    FormApp.createTextValidation().requireWholeNumber().build());
  form.addParagraphTextItem().setTitle(Q.summary);
  form.addParagraphTextItem().setTitle(Q.outcomes);
  form.addParagraphTextItem().setTitle(Q.challenges)
    .setHelpText('Example: Sound system started late | Test it one hour before');
  form.addParagraphTextItem().setTitle(Q.comments);
  form.addMultipleChoiceItem().setTitle(Q.rating).setChoiceValues(['5', '4', '3', '2', '1'])
    .setHelpText('5 Excellent, 4 Very Good, 3 Good, 2 Fair, 1 Poor');
  form.addParagraphTextItem().setTitle(Q.learning);
  form.addParagraphTextItem().setTitle(Q.contribution);
  form.addParagraphTextItem().setTitle(Q.income)
    .setHelpText('Example: Council funds | Cash advance | 1500');
  form.addParagraphTextItem().setTitle(Q.expenses)
    .setHelpText('Example: OR-1023 | Snacks | 50 packs of biscuits | 750');
  return form;
}

/** Fake data only. Dated inside the school year so you can check the due date. */
function addTestEvent() {
  var sheet = SpreadsheetApp.getActiveSpreadsheet().getSheetByName('Events');
  if (!sheet) throw new Error('Run "1. Set up" first.');
  var headers = sheet.getRange(1, 1, 1, sheet.getLastColumn()).getDisplayValues()[0];
  var fake = {
    'Activity Code': 'TEST-0001',
    'Event Title': 'TEST - Sample Coding Night',
    'Nature of Activity': 'Scientia',
    'Project Head': 'Juan Test Dela Cruz; Maria Test Santos; Pedro Test Reyes',
    'Contact No': '0900 000 0000',
    'Date': Utilities.parseDate('2026-12-10', TIME_ZONE, 'yyyy-MM-dd'),
    'Start Time': '1:00 PM',
    'End Time': '5:00 PM',
    'Venue': 'Test Room 101',
    'Participants': 'Test students',
    'Objective 1': 'Practice basic coding (fake)',
    'Objective 2': 'Meet other students (fake)'
  };
  var row = sheet.getLastRow() + 1;
  Object.keys(fake).forEach(function (name) {
    sheet.getRange(row, headers.indexOf(name) + 1).setValue(fake[name]);
  });
  sheet.setActiveRange(sheet.getRange(row, 1));
}
