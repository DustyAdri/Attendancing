// The Activity Request form: one form for every event, filled before the event.

var REQUEST_FORM_SETTING = 'Request form link';
var SECRETARY_HELP = 'Type the Secretary\'s name. It is printed above the Secretary signature line.';
var SDGS = ['SDG 1: No Poverty', 'SDG 2: Zero Hunger', 'SDG 3: Good Health and Well-being',
  'SDG 4: Quality Education', 'SDG 5: Gender Equality', 'SDG 6: Clean Water and Sanitation',
  'SDG 7: Affordable and Clean Energy', 'SDG 8: Decent Work and Economic Growth',
  'SDG 9: Industry, Innovation and Infrastructure', 'SDG 10: Reduced Inequalities',
  'SDG 11: Sustainable Cities and Communities',
  'SDG 12: Responsible Consumption and Production', 'SDG 13: Climate Action',
  'SDG 14: Life Below Water', 'SDG 15: Life on Land',
  'SDG 16: Peace, Justice and Strong Institutions', 'SDG 17: Partnerships for the Goals'];

function createRequestForm_() {
  var form = FormApp.create('CISCO Activity Request');
  form.setDescription('Fill this before your event. Write only what is true. ' +
    'If you do not know something yet, leave it blank.');

  function title(item, key, help) {
    item.setTitle(RQ[key]);
    if (help) item.setHelpText(help);
    return item;
  }
  function short(key, help) { return title(form.addTextItem(), key, help); }
  function long(key, help) { return title(form.addParagraphTextItem(), key, help); }
  function pick(key, choices, help) {
    return title(form.addMultipleChoiceItem(), key, help).setChoiceValues(choices);
  }
  function boxes(key, choices, help) {
    return title(form.addCheckboxItem(), key, help).setChoiceValues(choices);
  }
  function page(heading) { return form.addPageBreakItem().setTitle(heading); }

  var where = title(form.addMultipleChoiceItem(), 'campus').setRequired(true);

  var offPage = page('Off-campus details');
  long('address');
  short('mapLink');
  short('venueContact');
  short('faculty');
  boxes('transport', TRANSPORT);
  short('vehicleNo');
  long('inCharge', 'One per line: name | position or task | contact number. ' +
    'Include one line with the position Faculty Adviser.');
  long('special', 'Arrangements for them, or NONE');
  short('firstAidKit', 'name | contact number');
  long('firstAider', 'One per line: name | contact number | certificate expiry');
  short('hospital1', 'name | address | contact number');
  short('hospital2', 'name | address | contact number');
  short('police', 'name | address | contact number');
  short('fire', 'name | address | contact number');
  short('orientation', 'venue | date and time');
  long('contingency', 'What you will do about weather, crowds, communication, emergencies');
  short('course');

  var detailsPage = page('Activity details');
  short('name', SECRETARY_HELP).setRequired(true);
  short('title').setRequired(true);
  pick('nature', NATURES);
  pick('category', ['Co-Curricular', 'Extra-Curricular']);
  boxes('types', Object.keys(ACTIVITY_TYPES).map(function (k) { return ACTIVITY_TYPES[k]; }),
    'Tick all that apply. Leave empty if none.');
  pick('role', ['Organizer', 'Co-organizer', 'Participant']);
  short('partner', 'If co-organized');
  pick('partnerKind', ['Internal', 'External']);
  short('organizer', 'If your organization only participates');
  short('head', 'If more than one, put ; between names. The main one first.').setRequired(true);
  short('contact');
  form.addDateItem().setTitle(RQ.date).setRequired(true);
  form.addDateItem().setTitle(RQ.endDate).setHelpText('Only if more than one day');
  form.addTimeItem().setTitle(RQ.start);
  form.addTimeItem().setTitle(RQ.end);
  short('venue');
  boxes('target', TARGETS);
  short('expected').setValidation(FormApp.createTextValidation().requireWholeNumber().build());
  long('rationale');
  long('objectives', 'One per line, up to ' + MAX_OBJECTIVES);
  boxes('sdgs', SDGS);
  [1, 2, 3].forEach(function (day) {
    long('program' + day, 'One per line: time | activity | description | person in charge');
  });
  short('funds');
  long('budget', 'One per line: category | estimated cost. Or NONE.');
  long('participants', 'One per line: Last name, First name');
  var speaker = title(form.addMultipleChoiceItem(), 'speaker').setRequired(true);

  var speakerPage = page('Speaker');
  short('session');
  long('sessionRationale');
  long('sessionObjectives', 'One per line, up to 3');
  short('speakerName');
  long('speakerBackground');

  where.setChoices([
    where.createChoice('In-campus', detailsPage),
    where.createChoice('Off-campus', offPage)
  ]);
  speaker.setChoices([
    speaker.createChoice('Yes', speakerPage),
    speaker.createChoice('No', FormApp.PageNavigationType.SUBMIT)
  ]);
  return form;
}

/** For a request form made earlier: puts "Your name" just above the activity title. */
function addSecretaryQuestion_(form) {
  var titles = form.getItems().map(function (item) { return item.getTitle(); });
  if (titles.indexOf(RQ.name) !== -1) return;
  var item = form.addTextItem().setTitle(RQ.name).setRequired(true).setHelpText(SECRETARY_HELP);
  var at = titles.indexOf(RQ.title);
  if (at !== -1) form.moveItem(item.getIndex(), at);
}

/** For a request form made earlier: puts the venue contact below the map link. */
function addVenueContactQuestion_(form) {
  var titles = form.getItems().map(function (item) { return item.getTitle(); });
  if (titles.indexOf(RQ.venueContact) !== -1) return;
  var item = form.addTextItem().setTitle(RQ.venueContact);
  var at = titles.indexOf(RQ.mapLink);
  if (at !== -1) form.moveItem(item.getIndex(), at + 1);
}

/** All request form answers, oldest first: { id, answers: {key: value} }. */
function requestResponses_() {
  var id = idFromLink_(settingValue_(REQUEST_FORM_SETTING));
  if (!id) throw new Error('No request form yet. Run "1. Set up" first.');
  var keys = {};
  Object.keys(RQ).forEach(function (key) { keys[RQ[key]] = key; });

  return FormApp.openById(id).getResponses().map(function (response) {
    var answers = {};
    response.getItemResponses().forEach(function (itemResponse) {
      var key = keys[itemResponse.getItem().getTitle()];
      var value = itemResponse.getResponse();
      if (key && value !== null && String(value).trim() !== '') answers[key] = value;
    });
    return { id: response.getId(), answers: answers };
  });
}

/** Adds new request form answers to the Events tab. */
function importRequests() {
  var sheet = SpreadsheetApp.getActiveSpreadsheet().getSheetByName('Events');
  if (!sheet || sheet.getRange(1, 1, 1, sheet.getLastColumn()).getDisplayValues()[0]
      .indexOf('Request ID') === -1) {
    throw new Error('Run "1. Set up" first. It adds the new columns.');
  }
  var days = schoolDays_();
  var today = Utilities.formatDate(new Date(), TIME_ZONE, 'yyyy-MM-dd');
  var notes = [];

  requestResponses_().forEach(function (response) {
    var events = [];
    for (var row = 2; row <= sheet.getLastRow(); row++) events.push(readEvent_(sheet, row));
    var imported = events.some(function (e) {
      return e['Request ID'].split(/\s+/).indexOf(response.id) !== -1;
    });
    if (imported) return;

    var values = requestToRow(response.answers);
    var title = values['Event Title'];
    if (!title) return;
    // Sending the form again for the same title and date updates that row.
    var event = events.filter(function (e) {
      return e['Event Title'].toLowerCase() === title.toLowerCase() &&
        e.start === response.answers.date;
    })[0];
    var isNew = !event;
    if (isNew) event = readEvent_(sheet, Math.max(sheet.getLastRow(), 1) + 1);

    Object.keys(values).forEach(function (name) {
      var value = values[name];
      if (name === 'Date' || name === 'End Date') {
        value = Utilities.parseDate(value, TIME_ZONE, 'yyyy-MM-dd');
      }
      writeCell_(event, name, value);
    });
    ensureId_(event);
    writeCell_(event, 'Request ID', (event['Request ID'] + ' ' + response.id).trim());

    event = readEvent_(sheet, event.row);
    writeFilingDeadline_(event, days);
    var deadline = event['Filing Deadline'];
    var line = (isNew ? 'Added: ' : 'Updated: ') + title + ' (file by ' + (deadline || '?') +
      (deadline && deadline < today ? ', ALREADY PASSED' : '') + ')';
    if (response.answers.objectives &&
        lines(response.answers.objectives).length > MAX_OBJECTIVES) {
      line += '. Only ' + MAX_OBJECTIVES + ' objectives fit in the Sheet';
    }
    notes.push(line);
  });

  SpreadsheetApp.getUi().alert(notes.length
    ? notes.join('\n') + '\n\nNow type the Activity Code from the tracker.'
    : 'No new activity requests.');
}

function writeFilingDeadline_(event, schoolDays) {
  if (event.headers.indexOf('Filing Deadline') === -1 || !event['Campus'] || !event.start) return;
  var deadline = filingDeadline(event.start, schoolDays, {
    offCampus: event['Campus'] === 'Off-campus',
    types: splitTypes(event['Activity Types'])
  });
  writeCell_(event, 'Filing Deadline', deadline || 'No calendar for this date');
}
