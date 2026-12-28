/**
 * Logic.gs - rules only (school days, due dates, missing items).
 * Nothing here talks to Google, so it can be tested on a computer.
 */

var DUE_SCHOOL_DAYS = 6;
var MAX_OBJECTIVES = 5;

// School days of AY 2026-2027, from the academic calendar (checked by the Secretary).
// "10-15" means the 10th to the 15th. Sundays are never listed.
var CALENDAR_2026_2027 = {
  '2026-08': '10-15,17-20,22,24-29',
  '2026-09': '1-5,7-8,10-12,14-19,21-26,28-30',
  '2026-10': '1-3,5-10,12-17,19-24,26-31',
  '2026-11': '3-7,9-14,16-21,23-28',
  '2026-12': '1-5,7,9-12',
  '2027-01': '11-16,19-23,25-30',
  '2027-02': '1-5,8-13,15-20,22-23,26-27',
  '2027-03': '1-6,8-9,11-13,15-20,22-24,29-31',
  '2027-04': '1-3,5-8,10,12-17,19-24,26-30',
  '2027-05': '3-8,10-15,17-18',
  '2027-06': '7-11,14-18,21-25,28-30',
  '2027-07': '1-2,5-9,12-16'
};

/** Returns every school day as 'yyyy-MM-dd' text, in order. */
function expandCalendar(calendar) {
  var days = [];
  Object.keys(calendar).sort().forEach(function (month) {
    calendar[month].split(',').forEach(function (part) {
      var ends = part.split('-').map(Number);
      for (var d = ends[0]; d <= (ends[1] || ends[0]); d++) {
        days.push(month + '-' + (d < 10 ? '0' : '') + d);
      }
    });
  });
  return days;
}

/**
 * The 6th school day after the event ends. Returns '' when the School Days
 * list does not cover that period. It never guesses.
 */
function dueDate(endDate, schoolDays) {
  if (!endDate || !schoolDays.length) return '';
  var first = new Date(schoolDays[0] + 'T00:00:00Z').getTime();
  var end = new Date(endDate + 'T00:00:00Z').getTime();
  if (first - end > 14 * 24 * 60 * 60 * 1000) return ''; // long before the calendar starts
  var after = schoolDays.filter(function (d) { return d > endDate; });
  return after.length >= DUE_SCHOOL_DAYS ? after[DUE_SCHOOL_DAYS - 1] : '';
}

function clean(value) {
  return String(value === null || value === undefined ? '' : value).trim();
}

function missing(label) {
  return '[MISSING: ' + label + ']';
}

function lines(value) {
  return clean(value).split(/\r?\n/).map(clean).filter(function (l) { return l !== ''; });
}

/** Numbered list: "1) ..." on each line. Removes numbers the writer already typed. */
function numbered(value) {
  return lines(value).map(function (line, i) {
    return (i + 1) + ') ' + line.replace(/^(\d+[.)]|[-•*])\s+/, '');
  }).join('\n');
}

/** '1,500.50', 'PHP 1500' or '₱1500' -> number. Anything unclear -> null. */
function parseAmount(value) {
  var t = clean(value).replace(/^(₱|php|p)\s*/i, '').replace(/,/g, '');
  return /^\d+(\.\d{1,2})?$/.test(t) ? Number(t) : null;
}

function money(n) {
  var parts = Math.abs(n).toFixed(2).split('.');
  parts[0] = parts[0].replace(/\B(?=(\d{3})+(?!\d))/g, ',');
  return (n < 0 ? '-' : '') + '₱' + parts.join('.');
}

/**
 * Reads the income or expense box. One item per line, parts split by "|".
 * The last part is always the amount. NONE means there was nothing.
 */
function parseMoneyList(value, partNames, listName) {
  var result = { rows: [], total: 0, problems: [] };
  var list = lines(value);
  var count = partNames.length;

  if (!list.length) {
    result.problems.push(listName + ' (type the items, or NONE)');
    result.total = null;
    result.rows.push(partNames.map(function () { return missing(listName.toLowerCase()); }));
    return result;
  }
  if (list.length === 1 && /^none\.?$/i.test(list[0])) {
    result.rows.push(partNames.map(function (n, i) { return i === 0 ? 'None' : '—'; }));
    return result;
  }

  list.forEach(function (line, index) {
    var parts = line.split('|').map(clean);
    var where = listName + ' line ' + (index + 1);
    if (parts.length !== count) {
      result.problems.push(where + ' needs ' + count + ' parts split by |');
      result.total = null;
      var row = partNames.map(function () { return ''; });
      row[0] = '[CHECK LINE: ' + line + ']';
      row[count - 1] = missing('amount');
      result.rows.push(row);
      return;
    }
    var cells = parts.map(function (part, i) {
      if (part) return part;
      result.problems.push(where + ': no ' + partNames[i]);
      return missing(partNames[i]);
    });
    var amount = parseAmount(parts[count - 1]);
    if (amount === null) {
      if (parts[count - 1]) result.problems.push(where + ': amount is not a number');
      cells[count - 1] = missing('amount');
      result.total = null;
    } else {
      cells[count - 1] = money(amount);
      if (result.total !== null) result.total += amount;
    }
    result.rows.push(cells);
  });
  return result;
}

/**
 * Turns one event row and the form answers into the text for the report.
 * event and answers are plain objects. Returns { text, tables, missingList }.
 */
function buildReport(event, answers, photoCount) {
  var gaps = [];
  function need(value, label) {
    var v = clean(value);
    if (v) return v;
    gaps.push(label);
    return missing(label);
  }
  function needList(value, label) {
    var v = numbered(value);
    if (v) return v;
    gaps.push(label);
    return missing(label);
  }

  var text = {
    CODE: need(event['Activity Code'], 'Activity Code'),
    NATURE: need(event['Nature of Activity'], 'Nature of Activity'),
    HEAD: need(event['Project Head'], 'Project Head'),
    CONTACT: need(event['Contact No'], 'Contact No'),
    TITLE: need(event['Event Title'], 'Event Title'),
    DATE: need(event['Date text'], 'Date'),
    START: need(event['Start Time'], 'Start Time'),
    END: need(event['End Time'], 'End Time'),
    VENUE: need(event['Venue'], 'Venue'),
    PARTICIPANTS: need(event['Participants'], 'Participants'),
    ACTUAL: need(answers.actual, 'Actual number of participants'),
    SUMMARY: need(answers.summary, 'What happened'),
    OUTCOMES: needList(answers.outcomes, 'Outcomes'),
    COMMENTS: numbered(answers.comments) || '—',
    RATING: need(answers.rating, 'Rating'),
    LEARNING: need(answers.learning, 'Greatest learning'),
    CONTRIBUTION: need(answers.contribution, 'Holistic development')
  };

  var objectives = [];
  for (var i = 1; i <= MAX_OBJECTIVES; i++) {
    var objective = clean(event['Objective ' + i]);
    if (!objective) continue;
    objectives.push([
      (objectives.length + 1) + ') ' + objective,
      need((answers.met || [])[i - 1], 'How objective ' + i + ' was met')
    ]);
  }
  if (!objectives.length) objectives.push([need('', 'Objectives (Events tab)'), missing('how it was met')]);

  var challenges = lines(answers.challenges).map(function (line, index) {
    var parts = line.split('|').map(clean);
    var label = 'Challenge line ' + (index + 1);
    return [
      (index + 1) + ') ' + need(parts[0], label + ': challenge'),
      need(parts.slice(1).join(' '), label + ': recommendation (after the |)')
    ];
  });
  if (!challenges.length) {
    gaps.push('Challenges and recommendations');
    challenges.push([missing('challenges'), missing('recommendations')]);
  }

  var income = parseMoneyList(answers.income, ['source', 'description', 'amount'], 'Income');
  var expenses = parseMoneyList(answers.expenses,
    ['receipt no.', 'item', 'description', 'amount'], 'Expenses');
  gaps = gaps.concat(income.problems, expenses.problems);

  // A total is shown only when every amount in it is readable.
  text.TOTAL_INCOME = income.total === null ? missing('total income') : money(income.total);
  text.TOTAL_EXPENSES = expenses.total === null ? missing('total expenses') : money(expenses.total);
  text.SUM_INCOME = text.TOTAL_INCOME;
  text.SUM_EXPENSES = text.TOTAL_EXPENSES;
  text.BALANCE = income.total === null || expenses.total === null
    ? missing('balance')
    : money(Math.round((income.total - expenses.total) * 100) / 100);

  if (!photoCount) gaps.push('Photos');

  return {
    text: text,
    tables: [
      { tokens: ['OBJ', 'HOW'], rows: objectives },
      { tokens: ['CHALLENGE', 'RECOMMENDATION'], rows: challenges },
      { tokens: ['SOURCE', 'INCOME_DESC', 'INCOME_AMT'], rows: income.rows },
      { tokens: ['OR_NO', 'ITEM', 'EXP_DESC', 'EXP_AMT'], rows: expenses.rows }
    ],
    missingList: gaps
  };
}

function eventStatus(info) {
  if (info.submitted) return 'Submitted';
  var status = !info.hasResponse ? 'Waiting for form'
    : info.missingCount ? 'Missing items' : 'Ready to sign';
  if (info.due && info.today > info.due) status += ' - OVERDUE';
  return status;
}
