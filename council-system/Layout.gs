// How the tabs look: the school calendar and the In-Campus / Off-Campus trackers.

var SCHOOL_DAY_HEADER = 'School Day';
var CALENDAR_LIST_COLUMN = 34; // AH: the list of school days, beside the calendar

/** Dates in the "School Day" column of the School Days tab. */
function schoolDayValues_(sheet) {
  var data = sheet.getDataRange().getValues();
  var column = data[0].indexOf(SCHOOL_DAY_HEADER);
  if (column === -1) return [];
  return data.slice(1).map(function (row) { return row[column]; })
    .filter(function (value) { return value instanceof Date; });
}

/**
 * Draws one school year of month calendars. A day is shaded when its date is in
 * the list on the right, so editing the list updates the calendar.
 */
function setUpSchoolDaysTab_(ss) {
  var sheet = ss.getSheetByName('School Days');
  var days;
  if (sheet) {
    days = schoolDayValues_(sheet);
    if (!days.length) {
      throw new Error('The School Days tab has no "School Day" list, so it was not changed.');
    }
  } else {
    sheet = ss.insertSheet('School Days');
    days = expandCalendar(CALENDAR_2026_2027).map(function (day) {
      return Utilities.parseDate(day, TIME_ZONE, 'yyyy-MM-dd');
    });
  }
  days.sort(function (a, b) { return a - b; });
  var year = academicYear(Utilities.formatDate(days[days.length - 1], TIME_ZONE, 'yyyy-MM-dd'));

  var extra = CALENDAR_LIST_COLUMN - sheet.getMaxColumns();
  if (extra > 0) sheet.insertColumnsAfter(sheet.getMaxColumns(), extra);
  if (days.length + 1 > sheet.getMaxRows()) {
    sheet.insertRowsAfter(sheet.getMaxRows(), days.length + 1 - sheet.getMaxRows());
  }
  sheet.setFrozenRows(0);
  sheet.getRange(1, 1, sheet.getMaxRows(), sheet.getMaxColumns()).breakApart();
  sheet.clear();
  sheet.clearConditionalFormatRules();
  sheet.setHiddenGridlines(true);

  sheet.setColumnWidth(1, 20);
  for (var c = 2; c <= 32; c++) sheet.setColumnWidth(c, (c - 1) % 8 === 0 ? 16 : 30);
  sheet.setColumnWidth(33, 30);
  sheet.setColumnWidth(CALENDAR_LIST_COLUMN, 140);

  sheet.getRange('A1:AF2').setBackground('#6fa8dc').setFontColor('#ffffff')
    .setFontFamily('IBM Plex Serif');
  sheet.getRange('B1').setValue('USC Computer and Information Sciences Council ' +
    year + ' - ' + (year + 1)).setFontSize(12);
  sheet.getRange('B2').setValue('School Calendar').setFontSize(28).setFontWeight('bold');
  sheet.getRange('B3').setValue('Shaded days are school days. To change them, edit the list ' +
    'in column AH.').setFontStyle('italic').setFontColor('#666666');

  calendarMonths(year).forEach(function (month, i) {
    var row = 4 + Math.floor(i / 4) * 9;
    var column = 2 + (i % 4) * 8;
    sheet.getRange(row, column, 8, 7).setFontFamily('Century Gothic')
      .setHorizontalAlignment('center')
      .setBorder(true, true, true, true, true, true, '#bfbfbf',
        SpreadsheetApp.BorderStyle.SOLID);
    sheet.getRange(row, column, 1, 7).merge().setNumberFormat('@').setValue(month.title)
      .setBackground('#2e75b5').setFontColor('#ffffff').setFontSize(12);
    sheet.getRange(row + 1, column, 1, 7).setValues([['S', 'M', 'T', 'W', 'R', 'F', 'S']])
      .setBackground('#44546a').setFontColor('#ffffff').setFontWeight('bold');
    sheet.getRange(row + 2, column, 6, 7).setNumberFormat('d').setFontColor('#999999')
      .setValues(month.weeks.map(function (week) {
        return week.map(function (day) {
          return day ? Utilities.parseDate(day, TIME_ZONE, 'yyyy-MM-dd') : '';
        });
      }));
  });

  sheet.getRange(1, CALENDAR_LIST_COLUMN).setValue(SCHOOL_DAY_HEADER).setFontWeight('bold')
    .setBackground('#ddebf7');
  sheet.getRange(2, CALENDAR_LIST_COLUMN, days.length, 1)
    .setValues(days.map(function (day) { return [day]; }))
    .setNumberFormat('yyyy-mm-dd (ddd)');

  var shade = SpreadsheetApp.newConditionalFormatRule()
    .whenFormulaSatisfied('=AND(ISNUMBER(B4),COUNTIF($AH$2:$AH,B4)>0)')
    .setBackground('#ddebf7').setFontColor('#000000')
    .setRanges([sheet.getRange('B4:AF30')]).build();
  sheet.setConditionalFormatRules([shade]);
}

// Copied from the In-Campus and Off-Campus sheets of the Secretaries' Task Tracker.
var NAME_BLUE = '#4274d9';
var AF_BLUE = '#a2c4c9';
var TRACKER_TYPES = ['Scientia', 'Virtus', 'Devotio', 'Organization Development'];
var TRACKERS = {
  'In-Campus': {
    title: 'In-Campus Events',
    widths: [69, 322, 142, 109, 107, 119, 50, 49, 46, 50, 93, 54, 212, 239],
    headers: ['Event Name', 'Due Date', 'Assigned to', 'Type', 'Status', 'AAF', 'AF1', 'AF2',
      'Post', 'Attendance', 'Scan', 'Remarks', 'Drive Link'],
    statuses: ['Not Started', 'In Progress', 'Done', 'Cancelled', 'Late (Approved)']
  },
  'Off-Campus': {
    title: 'Off-Campus Events',
    widths: [69, 226, 133, 108, 115, 115, 45, 43, 44, 44, 41, 43, 44, 42, 34, 37, 37, 47,
      98, 51, 42, 178, 158],
    headers: ['Event Name', 'Due Date', 'Assigned to', 'Type', 'Status', 'AAF', 'AF1', 'AF2',
      'AF3', 'AF4', 'AF5', 'AF6', 'AF7', 4, 5, 7, 'Post', 'Attendance', 'Scan', 150,
      'Remarks', 'Drive Link'],
    statuses: ['Not Started', 'In Progress', 'Done']
  }
};
var TRACKER_ROWS = 20;

/** Makes the two tracker tabs once. An existing tab is never changed. */
function setUpTrackerTabs_(ss) {
  Object.keys(TRACKERS).forEach(function (name) {
    if (ss.getSheetByName(name)) return;
    var tracker = TRACKERS[name];
    var sheet = ss.insertSheet(name, ss.getSheets().length);
    var count = tracker.headers.length; // the table starts in column B

    tracker.widths.forEach(function (width, i) { sheet.setColumnWidth(i + 1, width); });
    sheet.setRowHeight(1, 6).setRowHeight(2, 39).setRowHeight(3, 10);
    sheet.setRowHeights(4, TRACKER_ROWS + 1, 33);
    sheet.setHiddenGridlines(true);

    sheet.getRange(4, 2, TRACKER_ROWS + 1, count).setFontFamily('IBM Plex Serif')
      .setFontSize(11).setHorizontalAlignment('center').setVerticalAlignment('middle')
      .setWrap(true)
      .setBorder(true, true, true, true, true, true, '#000000', SpreadsheetApp.BorderStyle.SOLID);
    sheet.getRange(2, 2, 1, count).merge().setValue(tracker.title)
      .setBackground('#293681').setFontColor('#ffffff').setFontFamily('IBM Plex Serif')
      .setFontSize(14).setFontWeight('bold')
      .setHorizontalAlignment('center').setVerticalAlignment('middle');

    var colors = tracker.headers.map(function (header) {
      if (header === 'AAF') return '#9fc5e8';
      if (header === 'Remarks') return '#d0e7e6';
      if (header === 'Drive Link') return '#d9d2e9';
      var at = tracker.headers.indexOf(header);
      return at < tracker.headers.indexOf('AAF') ? NAME_BLUE : AF_BLUE;
    });
    sheet.getRange(4, 2, 1, count).setValues([tracker.headers]).setBackgrounds([colors])
      .setFontSize(12).setFontWeight('bold');

    function body(header, columns) {
      return sheet.getRange(5, tracker.headers.indexOf(header) + 2, TRACKER_ROWS, columns || 1);
    }
    function dropdown(header, choices) {
      body(header).setDataValidation(SpreadsheetApp.newDataValidation()
        .requireValueInList(choices, true).build());
    }
    dropdown('Type', TRACKER_TYPES);
    dropdown('Status', tracker.statuses);
    body('Due Date').setNumberFormat('mmm d, yyyy');
    body('AAF', tracker.headers.indexOf('Remarks') - tracker.headers.indexOf('AAF'))
      .insertCheckboxes();
    body('Remarks', 2).setFontSize(10);
  });
}

/**
 * Renames the "Form Responses 1" tabs after their forms. A tab you renamed yourself
 * keeps its name.
 */
function nameResponseTabs_(ss) {
  var names = {};
  [['Form link', 'Report Responses'], [REQUEST_FORM_SETTING, 'Request Responses'],
    [PERMIT_FORM_SETTING, 'Permit Responses']].forEach(function (form) {
    var id = idFromLink_(settingValue_(form[0]));
    if (id) names[id] = form[1];
  });
  SpreadsheetApp.flush(); // a form linked just now needs this before its tab shows
  ss.getSheets().forEach(function (sheet) {
    var url = sheet.getFormUrl();
    if (!url || !/^Form Responses/i.test(sheet.getName())) return;
    var name = names[FormApp.openByUrl(url).getId()];
    if (name && !ss.getSheetByName(name)) sheet.setName(name);
  });
}
