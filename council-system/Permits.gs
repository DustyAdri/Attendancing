// Signed parents permits: students upload a photo of theirs through one form.
// The script only files the images. It cannot tell whether a permit is really signed.

var PERMIT_FORM_SETTING = 'Permit form link';
var PERMIT_FOLDER = 'Parents Permits';
var PQ = { id: 'Event ID', student: 'Student name' };

function createPermitForm_() {
  var form = FormApp.create('CISCO Parents Permit Upload');
  form.setDescription('Upload a clear photo of your parents permit, signed by your ' +
    'parent or guardian.');
  form.addTextItem().setTitle(PQ.id).setRequired(true)
    .setHelpText('Already filled in by the link you received. Do not change it.');
  form.addTextItem().setTitle(PQ.student).setRequired(true)
    .setHelpText('Last name, First name');
  return form;
}

function permitForm_() {
  var id = idFromLink_(settingValue_(PERMIT_FORM_SETTING));
  if (!id) throw new Error('No permit form yet. Run "1. Set up" first.');
  return FormApp.openById(id);
}

/** Writes the upload link for this event. Students get this link. */
function writePermitLink_(event) {
  var form = permitForm_();
  var idItem = form.getItems().filter(function (item) { return item.getTitle() === PQ.id; })[0];
  var response = form.createResponse()
    .withItemResponse(idItem.asTextItem().createResponse(event['Event ID']));
  writeCell_(event, 'Permit Link', response.toPrefilledUrl());
}

/**
 * Moves this event's uploaded permits into its folder, named after the student.
 * A permit you put in the Trash does not count.
 */
function collectPermits_(event, folder) {
  var result = { names: [], files: [], problems: [] };
  var target = null;
  permitForm_().getResponses().forEach(function (response) {
    var id = '';
    var student = '';
    var files = [];
    response.getItemResponses().forEach(function (itemResponse) {
      var item = itemResponse.getItem();
      var value = itemResponse.getResponse();
      if (item.getType() === FormApp.ItemType.FILE_UPLOAD) files = files.concat(value || []);
      else if (item.getTitle() === PQ.id) id = String(value).trim().toUpperCase();
      else if (item.getTitle() === PQ.student) student = String(value).trim();
    });
    if (id !== event['Event ID'].toUpperCase() || !student) return;

    files.forEach(function (fileId) {
      try {
        var file = DriveApp.getFileById(fileId);
        if (file.isTrashed()) return;
        target = target || childFolder_(folder, PERMIT_FOLDER);
        file.setName(student);
        file.moveTo(target);
        result.names.push(student);
        result.files.push({ name: student, file: file });
      } catch (e) {
        result.problems.push('The permit of ' + student + ' could not be opened or moved');
      }
    });
  });
  return result;
}

/**
 * One document with a signed permit on each page, in the same order as AF3.
 * Returns notes about uploads that must be printed separately.
 */
function makePermitDocument_(event, folder, files, participants) {
  var prefix = 'AF4 - Signed Parents Permits - ' + event['Event Title'] + ' (';
  var notes = [];
  var images = sortLikeList(files, participants).filter(function (item) {
    if (/^image\/(jpeg|png|gif)$/.test(item.file.getMimeType())) return true;
    notes.push('The permit of ' + item.name + ' is not a JPG or PNG, print it separately');
    return false;
  });

  var newId = '';
  if (images.length) {
    var stamp = Utilities.formatDate(new Date(), TIME_ZONE, 'yyyy-MM-dd HHmm');
    var doc = DocumentApp.create(prefix + stamp + ')');
    newId = doc.getId();
    DriveApp.getFileById(newId).moveTo(folder);
    var body = doc.getBody();
    body.setMarginTop(36).setMarginBottom(36).setMarginLeft(36).setMarginRight(36);

    images.forEach(function (item, i) {
      var heading = i === 0 ? body.getChild(0).asParagraph() : null;
      if (heading) {
        heading.setText(item.name);
      } else {
        body.appendPageBreak();
        body.appendParagraph(item.name);
      }
      try {
        var image = body.appendImage(item.file.getBlob());
        var scale = Math.min(1, 600 / image.getWidth(), 820 / image.getHeight());
        image.setWidth(Math.round(image.getWidth() * scale))
          .setHeight(Math.round(image.getHeight() * scale));
      } catch (e) {
        notes.push('The permit of ' + item.name + ' could not be added, print it separately');
      }
    });
    doc.saveAndClose();
  }

  // Drop the older copy, so a rejected permit does not stay in it.
  if (!event['Submitted On']) trashOlder_(folder, prefix, newId);
  return notes;
}

/** Menu: who has uploaded a permit, and who has not. */
function checkPermits() {
  var event = selectedEvent_();
  if (!event['Event ID']) throw new Error('Run "6. Make activity forms" for this event first.');
  if (event.headers.indexOf('Permit Link') === -1) {
    throw new Error('Run "1. Set up" again. It adds the new column.');
  }
  writePermitLink_(event);
  var folder = eventFolder_(event);
  var permits = collectPermits_(event, folder);
  var participants = requestAnswers_(event['Request ID']).participants;
  var status = permitStatus(participants, permits.names);
  var notes = makePermitDocument_(event, folder, permits.files, participants);
  permits.problems = permits.problems.concat(notes);

  var message = 'Uploaded: ' + status.done + ' of ' + status.marks.length +
    ' on the participant list.';
  if (status.waiting.length) message += '\n\nNot uploaded yet:\n- ' + status.waiting.join('\n- ');
  if (status.unlisted.length) {
    message += '\n\nUploaded, but the name is not on the list:\n- ' + status.unlisted.join('\n- ');
  }
  if (permits.problems.length) message += '\n\n' + permits.problems.join('\n');
  if (!permitForm_().getItems(FormApp.ItemType.FILE_UPLOAD).length) {
    message += '\n\nThe permit form has no "File upload" question yet. Add it by hand.';
  }
  message += '\n\nOpen each image and check the signature. ' +
    'Run "6. Make activity forms" again to update the ticks on AF3.';
  SpreadsheetApp.getUi().alert(message);
}
