var DUE_SCHOOL_DAYS = 6;
var MAX_OBJECTIVES = 5;
var MIN_PHOTOS = 4;
var SIGNATURE_PAIRS = 7; // spare two-name rows built into the template
var MAX_HEADS = 2 + SIGNATURE_PAIRS * 2;

// School days of notice needed before an activity (OSFA filing rules).
var FILING_DAYS_IN_CAMPUS = 15;
var FILING_DAYS_EARLY = 30; // off-campus, fundraising, and week-long

var ACTIVITY_TYPES = {
  strenuous: 'Sports / Strenuous',
  practice: 'Practices',
  symposium: 'Symposium / Training / Workshop',
  partner: 'Collaboration with NGO / LGU',
  ces: 'CES',
  fundraising: 'Fundraising',
  longRunning: 'Week-long or semester-long'
};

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

/** The year a school year starts in. August to December of that year, then January to July. */
function academicYear(isoDate) {
  var year = Number(isoDate.slice(0, 4));
  return Number(isoDate.slice(5, 7)) >= 8 ? year : year - 1;
}

/** August to July as month grids of six Sunday-to-Saturday weeks. Empty cells are ''. */
function calendarMonths(startYear) {
  var months = [];
  for (var i = 0; i < 12; i++) {
    var first = new Date(Date.UTC(startYear, 7 + i, 1));
    var year = first.getUTCFullYear();
    var month = first.getUTCMonth();
    var length = new Date(Date.UTC(year, month + 1, 0)).getUTCDate();
    var weeks = [];
    for (var w = 0; w < 6; w++) {
      var week = [];
      for (var d = 0; d < 7; d++) {
        var day = w * 7 + d - first.getUTCDay() + 1;
        week.push(day < 1 || day > length ? ''
          : new Date(Date.UTC(year, month, day)).toISOString().slice(0, 10));
      }
      weeks.push(week);
    }
    months.push({ title: MONTHS[month].toUpperCase() + ' ' + year, weeks: weeks });
  }
  return months;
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

/** Project heads typed in one cell, split by ";" or a new line. */
function headList(value) {
  return clean(value).split(/;|\r?\n/).map(clean).filter(function (n) { return n !== ''; });
}

/**
 * The first head signs beside the Secretary. The others go two per row, and a
 * last single one in the middle. "remove" lists the template rows not needed.
 */
function signatureSlots(heads) {
  var fill = { SIGN_HEAD: heads[0] || missing('Project Head') };
  var remove = [];
  var others = heads.slice(1, MAX_HEADS);
  var pairs = Math.floor(others.length / 2);
  for (var n = 1; n <= SIGNATURE_PAIRS; n++) {
    if (n <= pairs) {
      fill['SIGN_A' + n] = others[(n - 1) * 2];
      fill['SIGN_B' + n] = others[(n - 1) * 2 + 1];
    } else {
      remove.push('SIGN_A' + n);
    }
  }
  if (others.length % 2) fill.SIGN_SINGLE = others[others.length - 1];
  else remove.push('SIGN_SINGLE');
  return { fill: fill, remove: remove };
}

/** August-December is 1st Semester, January-May is 2nd, June-July is Summer. */
function semesterName(isoDate) {
  var month = Number(isoDate.slice(5, 7));
  return month >= 8 ? '1st Semester' : month <= 5 ? '2nd Semester' : 'Summer';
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

function numbered(value) {
  return lines(value).map(function (line, i) {
    return (i + 1) + ') ' + line.replace(/^(\d+[.)]|[-•*])\s+/, '');
  }).join('\n');
}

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

  var heads = headList(event['Project Head']);
  var text = {
    CODE: need(event['Activity Code'], 'Activity Code'),
    NATURE: need(event['Nature of Activity'], 'Nature of Activity'),
    HEAD: need(heads.join(', '), 'Project Head'),
    SECRETARY: need(answers.name, 'Secretary name ("Your name" in the form)'),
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

  if (photoCount < MIN_PHOTOS) {
    gaps.push('Photos: at least ' + MIN_PHOTOS + ' needed, found ' + photoCount);
  }

  var signatures = signatureSlots(heads);
  Object.keys(signatures.fill).forEach(function (token) { text[token] = signatures.fill[token]; });
  if (heads.length > MAX_HEADS) {
    gaps.push('Only ' + MAX_HEADS + ' project heads fit in the signatures, add the rest by hand');
  }

  return {
    text: text,
    tables: [
      { tokens: ['OBJ', 'HOW'], rows: objectives },
      { tokens: ['CHALLENGE', 'RECOMMENDATION'], rows: challenges },
      { tokens: ['SOURCE', 'INCOME_DESC', 'INCOME_AMT'], rows: income.rows },
      { tokens: ['OR_NO', 'ITEM', 'EXP_DESC', 'EXP_AMT'], rows: expenses.rows }
    ],
    missingList: gaps,
    removeSlots: signatures.remove
  };
}

/**
 * Which forms to fill and what to attach, from the requirements checklist.
 * request = { offCampus, types (list of ACTIVITY_TYPES values), hasSpeaker }
 */
function requirements(request) {
  var types = request.types || [];
  function has(type) { return types.indexOf(type) !== -1; }
  var physical = has(ACTIVITY_TYPES.strenuous) || has(ACTIVITY_TYPES.practice);
  var off = !!request.offCampus;

  var forms = ['Approval', 'AF1'];
  if (has(ACTIVITY_TYPES.symposium) || (off && request.hasSpeaker)) forms.push('AF2');
  if (physical || off) forms.push('AF3', 'AF4');
  if (off) forms.push('AF5', 'AF6', 'AF7', 'AF8');

  var attach = [];
  if (physical || off) attach.push('Medical Clearance');
  if (has(ACTIVITY_TYPES.strenuous) || off) attach.push('First Aider Certification');
  if (has(ACTIVITY_TYPES.partner)) attach.push('Invitation Letter or Memorandum of Agreement');
  if (off) attach.push('Consultation minutes', 'Course syllabus');
  return { forms: forms, attach: attach };
}

/**
 * Last day to file the forms. If two rules apply, the earlier date wins.
 * Returns '' when the School Days list does not cover the period.
 */
function filingDeadline(startDate, schoolDays, request) {
  if (!startDate || !schoolDays.length) return '';
  var twoWeeks = 14 * 24 * 60 * 60 * 1000;
  function time(day) { return new Date(day + 'T00:00:00Z').getTime(); }
  if (time(startDate) - time(schoolDays[schoolDays.length - 1]) > twoWeeks) return '';

  var types = request.types || [];
  var early = request.offCampus || types.indexOf(ACTIVITY_TYPES.fundraising) !== -1;
  var notice = early ? FILING_DAYS_EARLY : FILING_DAYS_IN_CAMPUS;
  var before = schoolDays.filter(function (d) { return d < startDate; });
  if (before.length < notice) return '';
  var deadline = before[before.length - notice];

  if (types.indexOf(ACTIVITY_TYPES.longRunning) !== -1) {
    var semester = schoolDays.filter(function (d) {
      return d.slice(0, 4) === startDate.slice(0, 4) && semesterName(d) === semesterName(startDate);
    });
    if (semester.length <= FILING_DAYS_EARLY) return '';
    var latest = semester[FILING_DAYS_EARLY]; // 30th school day after the first one
    if (latest < deadline) deadline = latest;
  }
  return deadline;
}

// Request form questions. The script finds answers by these titles, so do not rename them.
var RQ = {
  name: 'Your name',
  campus: 'Where is the activity?',
  address: 'Venue (complete address)',
  mapLink: 'Google Map location (link)',
  venueContact: 'Contact number of the venue',
  faculty: 'Number of accompanying USC faculty or employees',
  transport: 'Means of transportation',
  vehicleNo: 'USC vehicle reservation number',
  inCharge: 'Persons in charge',
  special: 'Participants with disability or medical needs',
  firstAidKit: 'Person assigned to the first aid kit',
  firstAider: 'Trained first aider',
  hospital1: 'Primary hospital near the venue',
  hospital2: 'Tertiary hospital near the venue',
  police: 'Police department near the venue',
  fire: 'Fire department near the venue',
  orientation: 'Pre-departure orientation',
  contingency: 'Event contingency plan',
  course: 'Course of the participants',
  title: 'Activity title',
  nature: 'Nature of activity',
  category: 'Category',
  types: 'Type of activity',
  role: 'Role of the organization',
  partner: 'Partner organization',
  partnerKind: 'The partner organization is',
  organizer: 'Organizer of the activity',
  head: 'Project head(s)',
  contact: 'Contact number of the main project head',
  date: 'Date (first day)',
  endDate: 'Last day',
  start: 'Start time',
  end: 'End time',
  venue: 'Venue',
  target: 'Target participants',
  expected: 'Expected number of participants',
  rationale: 'Rationale',
  objectives: 'Objectives',
  sdgs: 'Sustainable Development Goals supported',
  program1: 'Program - day 1',
  program2: 'Program - day 2',
  program3: 'Program - day 3',
  funds: 'Source of funds',
  budget: 'Budget',
  participants: 'Names of participants',
  speaker: 'Is there a speaker?',
  session: 'Session topic or title',
  sessionRationale: 'Rationale of the session',
  sessionObjectives: 'Objectives of the session',
  speakerName: 'Speaker\'s full name',
  speakerBackground: 'Speaker\'s background'
};

function splitTypes(value) {
  return clean(value).split(';').map(clean).filter(function (t) { return t !== ''; });
}

/** "13:05" becomes "1:05 PM". Anything else is kept as typed. */
function clockTime(value) {
  var match = clean(value).match(/^(\d{1,2}):(\d{2})$/);
  if (!match) return clean(value);
  var hour = Number(match[1]);
  return (hour % 12 || 12) + ':' + match[2] + (hour < 12 ? ' AM' : ' PM');
}

/**
 * The Events tab cells that a request answer fills. Unanswered questions are
 * left out, so they do not erase what is already in the row.
 */
function requestToRow(answers) {
  var row = {};
  function put(column, value) {
    if (clean(value)) row[column] = clean(value);
  }
  put('Event Title', answers.title);
  put('Nature of Activity', answers.nature);
  put('Project Head', answers.head);
  put('Contact No', answers.contact);
  put('Date', answers.date);
  put('End Date', answers.endDate);
  put('Start Time', clockTime(answers.start));
  put('End Time', clockTime(answers.end));
  put('Venue', answers.venue);
  put('Participants', [].concat(answers.target || []).join(', '));
  put('Campus', answers.campus);
  put('Activity Types', [].concat(answers.types || []).join('; '));

  var objectives = lines(answers.objectives).map(function (line) {
    return line.replace(/^(\d+[.)]|[-•*])\s+/, '');
  });
  if (objectives.length) {
    for (var i = 0; i < MAX_OBJECTIVES; i++) row['Objective ' + (i + 1)] = objectives[i] || '';
  }
  return row;
}

var TRANSPORT = ['PUVs', 'Personal Vehicles by Students', 'USC Vehicle', 'Private Vehicles',
  'Franchisee', 'Travel & Tour Operator'];
var TRANSPORT_TOKENS = ['TR_PUV', 'TR_OWN', 'TR_USC', 'TR_PRIV', 'TR_FRAN', 'TR_TOUR'];
var MONTHS = ['January', 'February', 'March', 'April', 'May', 'June', 'July', 'August',
  'September', 'October', 'November', 'December'];
var ORG_NAME = 'Computer and Information Sciences Council (CISCO)';
var NATURES = ['Scientia', 'Virtus', 'Devotio', 'Organizational Development', 'Special Interest'];
var TARGETS = ['Student Leaders', 'Members only', 'USC Students', 'Open to all'];
var PARTICIPANT_SLOTS = 60; // name rows on AF3

/** One row per line, parts split by "|": time | activity | description | person. */
function parseProgram(value, label) {
  var names = ['time', 'activity', 'description', 'person in charge'];
  var result = { rows: [], problems: [] };
  lines(value).forEach(function (line, index) {
    var parts = line.split('|').map(clean);
    var where = label + ' line ' + (index + 1);
    if (parts.length !== names.length) {
      result.problems.push(where + ' needs ' + names.length + ' parts split by |');
      result.rows.push(['[CHECK LINE: ' + line + ']', '', '', '']);
      return;
    }
    result.rows.push(parts.map(function (part, i) {
      if (part) return part;
      result.problems.push(where + ': no ' + names[i]);
      return missing(names[i]);
    }));
  });
  return result;
}

/**
 * Everything the activity form templates need. "needs" comes from requirements().
 * Only answered facts are used. The rest is marked as missing.
 */
function buildActivity(event, answers, needs) {
  var gaps = [];
  function need(value, label) {
    var v = clean(value);
    if (v) return v;
    gaps.push(label);
    return missing(label);
  }
  function tick(on) { return on ? '✓' : '  '; }
  /** Ticks the chosen boxes. Nothing chosen counts as missing. */
  function choose(tokens, choices, chosen, label) {
    var any = false;
    tokens.forEach(function (token, i) {
      var on = chosen.indexOf(choices[i]) !== -1;
      any = any || on;
      text[token] = tick(on);
    });
    if (!any && label) gaps.push(label);
  }

  var heads = headList(event['Project Head']);
  var types = splitTypes(event['Activity Types']);
  var role = clean(answers.role);
  var objectives = [];
  for (var i = 1; i <= MAX_OBJECTIVES; i++) {
    var objective = clean(event['Objective ' + i]);
    if (objective) objectives.push((objectives.length + 1) + ') ' + objective);
  }

  var text = {
    ORG: ORG_NAME,
    CODE: need(event['Activity Code'], 'Activity Code'),
    TITLE: need(event['Event Title'], 'Event Title'),
    DATE: need(event['Date text'], 'Date'),
    START: need(event['Start Time'], 'Start Time'),
    END: need(event['End Time'], 'End Time'),
    VENUE: need(event['Venue'], 'Venue'),
    HEAD: need(heads.join(', '), 'Project Head'),
    MAIN_HEAD: heads[0] || missing('Project Head'),
    SECRETARY: need(answers.name, 'Secretary name ("Your name" in the request form)'),
    CONTACT: need(event['Contact No'], 'Contact No'),
    EXPECTED: need(answers.expected, 'Expected number of participants'),
    RATIONALE: need(answers.rationale, 'Rationale'),
    OBJECTIVES: need(objectives.join('\n'), 'Objectives'),
    FUNDS: need(answers.funds, 'Source of funds'),
    PARTNER: role === 'Co-organizer'
      ? need(answers.partner, 'Partner organization') : clean(answers.partner),
    ORGANIZER: role === 'Participant'
      ? need(answers.organizer, 'Organizer of the activity') : clean(answers.organizer),
    C_IN: tick(event['Campus'] === 'In-campus'),
    C_OFF: tick(event['Campus'] === 'Off-campus')
  };

  choose(['C_CO', 'C_EXTRA'], ['Co-Curricular', 'Extra-Curricular'],
    [clean(answers.category)], 'Category');
  choose(['N_SCI', 'N_VIR', 'N_DEV', 'N_ORG', 'N_SPE'], NATURES,
    [clean(event['Nature of Activity'])], 'Nature of Activity');
  choose(['T_SPORT', 'T_SYMP', 'T_PARTNER', 'T_CES'],
    [ACTIVITY_TYPES.strenuous, ACTIVITY_TYPES.symposium, ACTIVITY_TYPES.partner,
      ACTIVITY_TYPES.ces], types);
  choose(['R_ORG', 'R_CO', 'R_PART'], ['Organizer', 'Co-organizer', 'Participant'], [role],
    'Role of the organization');
  choose(['P_INT', 'P_EXT'], ['Internal', 'External'], [clean(answers.partnerKind)],
    role === 'Co-organizer' ? 'Partner is internal or external' : '');
  choose(['G_LEAD', 'G_MEM', 'G_USC', 'G_OPEN'], TARGETS,
    clean(event['Participants']).split(',').map(clean), 'Target participants');

  // "SDG 4: Quality Education" ticks box S4.
  var sdgs = [].concat(answers.sdgs || []).map(function (s) {
    return Number((String(s).match(/^SDG (\d+)/) || [])[1]);
  });
  for (var n = 1; n <= 17; n++) text['S' + n] = tick(sdgs.indexOf(n) !== -1);
  if (!sdgs.length) gaps.push('Sustainable Development Goals');

  // Attachment boxes on the Approval Form: what this activity has to attach.
  for (var f = 1; f <= 8; f++) text['A_AF' + f] = tick(needs.forms.indexOf('AF' + f) !== -1);
  function attached(name) { return tick(needs.attach.indexOf(name) !== -1); }
  text.A_INV = attached('Invitation Letter or Memorandum of Agreement');
  text.A_MED = attached('Medical Clearance');
  text.A_AID = attached('First Aider Certification');

  var program = [];
  [1, 2, 3].forEach(function (day) {
    var parsed = parseProgram(answers['program' + day], 'Program day ' + day);
    gaps = gaps.concat(parsed.problems);
    if (parsed.rows.length) program.push({ day: day, rows: parsed.rows });
  });
  if (!program.length) {
    gaps.push('Program');
    program.push({ day: 1, rows: [[missing('program'), '', '', '']] });
  }

  var budget = parseMoneyList(answers.budget, ['category', 'estimated cost'], 'Budget');
  gaps = gaps.concat(budget.problems);
  text.B_TOTAL = budget.total === null ? missing('total') : money(budget.total);

  // The next fields are only reported as missing if their form is needed.
  function uses(form) { return needs.forms.indexOf(form) !== -1; }
  function needFor(form, value, label) { return uses(form) ? need(value, label) : clean(value); }

  // AF2: speaker
  text.SPK_TITLE = needFor('AF2', answers.session, 'Session topic or title');
  text.SPK_RATIONALE = needFor('AF2', answers.sessionRationale, 'Rationale of the session');
  text.SPK_NAME = needFor('AF2', answers.speakerName, 'Speaker\'s full name');
  text.SPK_BACK = needFor('AF2', answers.speakerBackground, 'Speaker\'s background');
  var goals = unnumbered(answers.sessionObjectives);
  text.SPK_OBJ1 = needFor('AF2', goals[0], 'Objectives of the session');
  text.SPK_OBJ2 = goals[1] || '';
  text.SPK_OBJ3 = goals[2] || '';
  if (uses('AF2') && goals.length > 3) gaps.push('Only 3 session objectives fit on AF2');

  // AF3: participants, sorted by last name ("Last name, First name")
  var people = participantList(answers.participants);
  var permits = permitStatus(answers.participants, answers.permits);
  for (var p = 1; p <= PARTICIPANT_SLOTS; p++) {
    text['NAME' + p] = people[p - 1] || '';
    text['PERMIT' + p] = permits.marks[p - 1] ? '✓' : '';
  }
  text.TOTAL_PERMITS = people.length ? String(permits.done) : '';
  if (uses('AF4') && permits.waiting.length) {
    gaps.push('Signed parents permits: ' + permits.waiting.length + ' of ' + people.length +
      ' not uploaded yet');
  }
  text.TOTAL_NAMES = people.length ? String(people.length)
    : needFor('AF3', '', 'Names of participants');
  if (uses('AF3')) {
    if (people.length > PARTICIPANT_SLOTS) {
      gaps.push('Only ' + PARTICIPANT_SLOTS + ' names fit on AF3, add the other ' +
        (people.length - PARTICIPANT_SLOTS) + ' by hand');
    }
    if (people.some(function (name) { return name.indexOf(',') === -1; })) {
      gaps.push('Some names on AF3 are not "Last name, First name", check the order');
    }
  }

  // AF4 and AF5: type of activity. Other boxes on these forms are ticked by hand.
  var kinds = {
    K_CONF: ACTIVITY_TYPES.symposium, K_SPORT: ACTIVITY_TYPES.strenuous,
    K_COMM: ACTIVITY_TYPES.ces, K_REHEARSE: ACTIVITY_TYPES.practice
  };
  var anyKind = false;
  Object.keys(kinds).forEach(function (token) {
    var on = types.indexOf(kinds[token]) !== -1;
    anyKind = anyKind || on;
    text[token] = tick(on);
  });
  if (uses('AF4') && !anyKind) gaps.push('Type of activity on AF4 and AF5: tick it by hand');

  // AF6: the date of each program day, counted from the first day of the event.
  program.forEach(function (day) {
    day.date = programDate(event.start, event.end, day.day);
    if (day.date) return;
    day.date = missing('date');
    if (uses('AF6')) gaps.push('Date of program day ' + day.day + ' (check Date and End Date)');
  });

  // AF7 and AF8: off-campus
  var trip = offCampusFields(event, answers);
  Object.keys(trip.text).forEach(function (token) { text[token] = trip.text[token]; });
  if (uses('AF7')) gaps = gaps.concat(trip.riskGaps);
  var address = needFor('AF7', answers.address, 'Venue (complete address)');
  var venue = clean(event['Venue']);
  text.ADDRESS = address || missing('complete address');
  text.DESTINATION = address && venue && address.toLowerCase().indexOf(venue.toLowerCase()) === -1
    ? venue + ', ' + address : text.ADDRESS;
  text.COURSE = needFor('AF8', answers.course, 'Course of the participants');
  text.STUDENTS = people.length ? String(people.length) : text.EXPECTED;
  if (uses('AF7') && people.length && clean(answers.expected) &&
      Number(answers.expected) !== people.length) {
    gaps.push('AF7 and AF8 say ' + people.length + ' students (your list), but the expected ' +
      'number is ' + clean(answers.expected) + ': check');
  }

  return {
    text: text, program: program, budget: budget.rows, persons: trip.persons, missingList: gaps
  };
}

/** "2027-03-20" plus day 2 is "March 21, 2027". '' when that day is not part of the event. */
function programDate(start, end, day) {
  if (!start) return '';
  var date = new Date(start + 'T00:00:00Z');
  date.setUTCDate(date.getUTCDate() + day - 1);
  if (date.toISOString().slice(0, 10) > (end || start)) return '';
  return MONTHS[date.getUTCMonth()] + ' ' + date.getUTCDate() + ', ' + date.getUTCFullYear();
}

/** The AF7 answers. One line of "a | b | c" is split into its parts. */
function offCampusFields(event, answers) {
  var text = {};
  var gaps = [];
  function split(value, names, label) {
    var parts = clean(value).split('|').map(clean);
    if (!clean(value)) gaps.push(label);
    return names.map(function (name, i) {
      if (parts[i]) return parts[i];
      if (clean(value)) gaps.push(label + ': ' + name);
      return missing(name);
    });
  }
  function need(value, label) {
    if (clean(value)) return clean(value);
    gaps.push(label);
    return missing(label);
  }
  function put(tokens, values) {
    tokens.forEach(function (token, i) { text[token] = values[i]; });
  }

  text.MAP = need(answers.mapLink, 'Google Map location');
  text.VENUE_NUM = need(answers.venueContact, 'Contact number of the venue');
  text.FACULTY = need(answers.faculty, 'Number of accompanying USC faculty or employees');

  var transport = [].concat(answers.transport || []);
  TRANSPORT.forEach(function (choice, i) {
    text[TRANSPORT_TOKENS[i]] = transport.indexOf(choice) !== -1 ? '✓' : '  ';
  });
  if (!transport.length) gaps.push('Means of transportation');
  text.VEHICLE = transport.indexOf('USC Vehicle') !== -1
    ? need(answers.vehicleNo, 'USC vehicle reservation number') : clean(answers.vehicleNo);

  var special = clean(answers.special);
  var none = /^(none|no)\.?$/i.test(special);
  text.PWD_Y = special && !none ? '✓' : '  ';
  text.PWD_N = none ? '✓' : '  ';
  text.PWD = none ? '' : need(special, 'Participants with disability or medical needs (or NONE)');

  put(['KIT_NAME', 'KIT_NUM'],
    split(answers.firstAidKit, ['name', 'contact number'], 'Person assigned to the first aid kit'));
  var aiders = lines(answers.firstAider);
  var aiderParts = ['name', 'contact number', 'certificate expiry'];
  var first = split(aiders[0], aiderParts, 'Trained first aider');
  put(['AID1', 'AID1_EXP'], [first[0] + ' / ' + first[1], first[2]]);
  text.AID2 = '';
  text.AID2_EXP = '';
  if (aiders[1]) {
    var second = split(aiders[1], aiderParts, 'Second first aider');
    put(['AID2', 'AID2_EXP'], [second[0] + ' / ' + second[1], second[2]]);
  }
  if (aiders.length > 2) gaps.push('Only 2 first aiders fit on AF7, add the others by hand');

  [['H1', 'hospital1', 'Primary hospital'], ['H2', 'hospital2', 'Tertiary hospital'],
    ['POL', 'police', 'Police department'], ['FIRE', 'fire', 'Fire department']]
    .forEach(function (place) {
      put([place[0], place[0] + '_ADDR', place[0] + '_NUM'],
        split(answers[place[1]], ['name', 'address', 'contact number'], place[2]));
    });
  put(['ORI_VENUE', 'ORI_TIME'],
    split(answers.orientation, ['venue', 'date and time'], 'Pre-departure orientation'));
  text.CONTINGENCY = numbered(answers.contingency);
  if (!text.CONTINGENCY) text.CONTINGENCY = need('', 'Event contingency plan');

  // The form has a ready row for the Faculty Adviser. The others follow.
  var adviser = null;
  var persons = [];
  lines(answers.inCharge).forEach(function (line, index) {
    var cells = split(line, ['name', 'position or task', 'contact number'],
      'Persons in charge line ' + (index + 1));
    if (!adviser && /advis[eo]r/i.test(cells[1])) adviser = cells;
    else persons.push(cells);
  });
  if (!lines(answers.inCharge).length) gaps.push('Persons in charge');
  if (!adviser) gaps.push('Faculty Adviser name and contact in "Persons in charge"');
  text.ADV_NAME = adviser ? adviser[0] : '';
  text.ADV_NUM = adviser ? adviser[2] : '';
  while (persons.length < 4) persons.push(['', '', '']);

  return { text: text, persons: persons, riskGaps: gaps };
}

function unnumbered(value) {
  return lines(value).map(function (line) { return line.replace(/^(\d+[.)]|[-•*])\s+/, ''); });
}

/** Participant names in the order used on AF3. */
function participantList(value) {
  return unnumbered(value).sort(function (a, b) {
    return a.toLowerCase().localeCompare(b.toLowerCase());
  });
}

/** Compares names without minding capitals, dots or extra spaces. */
function nameKey(name) {
  return clean(name).toLowerCase().replace(/\./g, '').replace(/\s*,\s*/g, ',')
    .replace(/\s+/g, ' ');
}

/** Sorts items by their place on the participant list. Other names go last. */
function sortLikeList(items, participants) {
  var listed = participantList(participants).map(nameKey);
  function place(item) {
    var at = listed.indexOf(nameKey(item.name));
    return at === -1 ? listed.length : at;
  }
  return items.slice().sort(function (a, b) {
    return place(a) - place(b) || nameKey(a.name).localeCompare(nameKey(b.name));
  });
}

/** Who on the participant list has an uploaded permit. */
function permitStatus(participants, uploaded) {
  var people = participantList(participants);
  var have = (uploaded || []).map(nameKey);
  var listed = people.map(nameKey);
  var marks = listed.map(function (key) { return have.indexOf(key) !== -1; });
  return {
    marks: marks,
    done: marks.filter(function (m) { return m; }).length,
    waiting: people.filter(function (name, i) { return !marks[i]; }),
    unlisted: (uploaded || []).filter(function (name, i) {
      return listed.indexOf(have[i]) === -1 && have.indexOf(have[i]) === i;
    })
  };
}

function eventStatus(info) {
  if (info.submitted) return 'Submitted';
  var status = !info.hasResponse ? 'Waiting for form'
    : info.missingCount ? 'Missing items' : 'Ready to sign';
  if (info.due && info.today > info.due) status += ' - OVERDUE';
  return status;
}
