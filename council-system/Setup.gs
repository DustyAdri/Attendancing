/**
 * Setup.gs - the "CISCO" menu, the Sheet tabs, the Google Form and fake test data.
 */

var TIME_ZONE = 'Asia/Manila';

var TYPED_COLUMNS = ['Event ID', 'Activity Code', 'Event Title', 'Nature of Activity',
  'Project Head', 'Contact No', 'Date', 'End Date', 'Start Time', 'End Time', 'Venue',
  'Participants', 'Objective 1', 'Objective 2', 'Objective 3', 'Objective 4', 'Objective 5',
  'Submitted On'];
var AUTO_COLUMNS = ['Due Date', 'Status', 'Missing Items', 'Form Link', 'Folder Link', 'Report Link'];

var NATURES = ['Scientia', 'Virtus', 'Devotio', 'Organizational Development', 'Special Interest'];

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
  expenses: 'Expenses (one per line: receipt no. | item | description | amount) - or NONE',
  photos: 'Photos'
};

function onOpen() {
  SpreadsheetApp.getUi().createMenu('CISCO')
    .addItem('1. Set up (first time only)', 'setUp')
    .addSeparator()
    .addItem('2. Prepare the selected event', 'prepareSelectedEvent')
    .addItem('3. Make report for the selected event', 'makeReportForSelectedEvent')
    .addItem('4. Update status of all events', 'updateAllStatus')
    .addSeparator()
    .addItem('Add a fake test event', 'addTestEvent')
    .addToUi();
}

/** Safe to run again: it only creates what is not there yet. */
function setUp() {
  var ss = SpreadsheetApp.getActiveSpreadsheet();
  ss.setSpreadsheetTimeZone(TIME_ZONE);
  setUpEventsTab_(ss);
  setUpSchoolDaysTab_(ss);
  var settings = setUpSettingsTab_(ss);

  if (!settingValue_('Main folder link')) {
    var folder = DriveApp.createFolder('Activity Approvals');
    settings.getRange('B2').setValue(folder.getUrl());
  }
  if (!settingValue_('Form link')) {
    var form = createForm_();
    // A copy of all answers also appears in a "Form Responses" tab.
    form.setDestination(FormApp.DestinationType.SPREADSHEET, ss.getId());
    settings.getRange('B3').setValue(form.getEditUrl());
  }
  SpreadsheetApp.getUi().alert('Set up is done.\n\nStill to do by hand:\n' +
    '1. Add the "Photos" file upload question to the form.\n' +
    '2. Upload the report template and paste its link in the Settings tab.\n\n' +
    'See HANDOVER.md.');
}

function setUpEventsTab_(ss) {
  if (ss.getSheetByName('Events')) return;
  var sheet = ss.insertSheet('Events', 0);
  var headers = TYPED_COLUMNS.concat(AUTO_COLUMNS);
  sheet.getRange(1, 1, 1, headers.length).setValues([headers])
    .setFontWeight('bold').setBackground('#cfe2f3').setWrap(true);
  sheet.getRange(1, TYPED_COLUMNS.length + 1, 1, AUTO_COLUMNS.length).setBackground('#d9d9d9');
  sheet.setFrozenRows(1);
  sheet.setFrozenColumns(3);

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
  column('Due Date').setNumberFormat('@');
  column('Nature of Activity').setDataValidation(
    SpreadsheetApp.newDataValidation().requireValueInList(NATURES, true).build());
}

function setUpSchoolDaysTab_(ss) {
  if (ss.getSheetByName('School Days')) return;
  var sheet = ss.insertSheet('School Days');
  var values = expandCalendar(CALENDAR_2026_2027).map(function (day) {
    return [Utilities.parseDate(day, TIME_ZONE, 'yyyy-MM-dd')];
  });
  sheet.getRange('A1').setValue('School Day').setFontWeight('bold');
  sheet.getRange(2, 1, values.length, 1).setValues(values).setNumberFormat('yyyy-mm-dd (ddd)');
  sheet.setColumnWidth(1, 160);
  sheet.setFrozenRows(1);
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
  form.addTextItem().setTitle(Q.name).setRequired(true);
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
    'Project Head': 'Juan Test Dela Cruz',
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
