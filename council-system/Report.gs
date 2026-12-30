function makeReportForSelectedEvent() {
  var event = selectedEvent_();
  if (!event['Event ID']) throw new Error('Run "2. Prepare the selected event" first.');

  var templateId = idFromLink_(settingValue_('Report template link'));
  if (!templateId) throw new Error('Paste the report template link in the Settings tab.');
  var template = DriveApp.getFileById(templateId);
  if (template.getMimeType() !== MimeType.GOOGLE_DOCS) {
    throw new Error('The template is still a Word file. Open it, then File > Save as Google Docs.');
  }

  var answers = allAnswers_();
  var given = answers[event['Event ID'].toUpperCase()] || { photos: [], met: [] };
  var folder = eventFolder_(event);
  var photos = movePhotos_(given.photos, folder);
  var report = buildReport(event, given, photos.images.length);
  var gaps = report.missingList.concat(photos.problems);
  if (!given.photos.length) gaps.push(photoHint_(event['Event ID']));

  var stamp = Utilities.formatDate(new Date(), TIME_ZONE, 'yyyy-MM-dd HHmm');
  var copy = template.makeCopy(
    'Post-Activity Report - ' + event['Event Title'] + ' (' + stamp + ')', folder);
  var doc = DocumentApp.openById(copy.getId());
  var body = doc.getBody();
  body.setMarginTop(36); // 0.5 inch

  if (!body.findText('\\{\\{SIGN_HEAD\\}\\}')) {
    doc.saveAndClose();
    copy.setTrashed(true);
    throw new Error('Your template is old. Upload the new Report_Template.docx and update Settings.');
  }
  removeSignatureSlots_(body, report.removeSlots);
  report.tables.forEach(function (table) { fillRows_(body, table.tokens, table.rows); });
  Object.keys(report.text).forEach(function (token) {
    replaceToken_(body, token, report.text[token]);
  });
  removeSpareRows_(body);
  insertPhotos_(body, photos.images);
  highlightMissing_(body);
  doc.saveAndClose();

  // A submitted report is kept as a record.
  var oldId = idFromLink_(event['Report Link']);
  if (oldId && !event['Submitted On']) trashFile_(oldId);
  writeCell_(event, 'Report Link', copy.getUrl());
  refreshStatus_(event, answers, schoolDays_());
  writeCell_(event, 'Missing Items', gaps.join('; '));
  if (gaps.length && !event['Submitted On']) {
    writeCell_(event, 'Status', event['Status'].replace('Ready to sign', 'Missing items'));
  }

  SpreadsheetApp.getUi().alert('Report saved in the event folder.\n\n' +
    (gaps.length ? 'MISSING:\n- ' + gaps.join('\n- ') : 'Nothing is missing. Please read it, then ' +
      'collect the signatures.'));
}

function replaceToken_(element, token, value) {
  var pattern = '\\{\\{' + token + '\\}\\}';
  var found = element.findText(pattern);
  while (found) {
    var text = found.getElement().asText();
    var start = found.getStartOffset();
    var end = found.getEndOffsetInclusive();
    var clean = String(value).replace(/\r\n?/g, '\n');
    if (clean) {
      // Insert inside the token first, so the new text copies its style (not the bold label's).
      text.insertText(start + 1, clean);
      text.deleteText(start + 1 + clean.length, end + clean.length);
      text.deleteText(start, start);
    } else {
      text.deleteText(start, end);
    }
    found = element.findText(pattern);
  }
}

function fillRows_(body, tokens, rows) {
  var found = body.findText('\\{\\{' + tokens[0] + '\\}\\}');
  if (!found) throw new Error('The template has no {{' + tokens[0] + '}} row.');
  var row = found.getElement();
  while (row.getType() !== DocumentApp.ElementType.TABLE_ROW) row = row.getParent();
  row = row.asTableRow();
  var table = row.getParentTable();
  var index = table.getChildIndex(row);

  rows.forEach(function (values, i) {
    var copy = table.insertTableRow(index + i, row.copy());
    tokens.forEach(function (token, c) { replaceToken_(copy, token, values[c]); });
  });
  row.removeFromParent();
}

function trashFile_(id) {
  try {
    DriveApp.getFileById(id).setTrashed(true);
  } catch (e) {
    // Already deleted, or owned by someone else: leave it.
  }
}

/** Each unused slot is three rows: space, names, role. */
function removeSignatureSlots_(body, tokens) {
  tokens.forEach(function (token) {
    var found = body.findText('\\{\\{' + token + '\\}\\}');
    if (!found) return;
    var row = found.getElement();
    while (row.getType() !== DocumentApp.ElementType.TABLE_ROW) row = row.getParent();
    var table = row.asTableRow().getParentTable();
    var index = table.getChildIndex(row);
    table.removeRow(index + 1);
    table.removeRow(index);
    table.removeRow(index - 1);
  });
}

/** Says why no photo was found. */
function photoHint_(eventId) {
  var uploads = getForm_().getItems(FormApp.ItemType.FILE_UPLOAD);
  return uploads.length
    ? 'No uploaded file in any form answer for ' + eventId
    : 'The form in the Settings tab has no "File upload" question';
}

/**
 * Moves uploaded photos into the event folder, so each photo is stored only once.
 * A photo you put in the Trash is left out of the report.
 */
function movePhotos_(fileIds, eventFolder) {
  var result = { images: [], problems: [] };
  if (!fileIds.length) return result;
  var found = eventFolder.getFoldersByName('Photos');
  var folder = found.hasNext() ? found.next() : eventFolder.createFolder('Photos');

  fileIds.forEach(function (id) {
    try {
      var file = DriveApp.getFileById(id);
      // Older versions copied photos under this name. Use that copy if it exists.
      var copies = folder.getFilesByName(id.slice(0, 6) + ' ' + file.getName());
      var photo = copies.hasNext() ? copies.next() : file;
      if (photo.isTrashed()) return;
      if (photo === file) {
        try {
          file.moveTo(folder);
        } catch (e) {
          result.problems.push('Photo "' + file.getName() + '" could not be moved to the event folder');
        }
      }
      if (/^image\/(jpeg|png|gif)$/.test(photo.getMimeType())) {
        result.images.push(photo);
      } else {
        result.problems.push('Photo "' + file.getName() + '" is not JPG or PNG, add it by hand');
      }
    } catch (e) {
      result.problems.push('A photo could not be opened');
    }
  });
  return result;
}

function insertPhotos_(body, files) {
  var found = body.findText('\\{\\{PHOTOS\\}\\}');
  if (!found) return;
  var paragraph = found.getElement().getParent().asParagraph();
  var failed = 0;

  if (files.length) {
    var empty = [];
    for (var r = 0; r < Math.ceil(files.length / 2); r++) empty.push(['', '']);
    var table = body.insertTable(body.getChildIndex(paragraph), empty);
    table.setBorderWidth(0).setColumnWidth(0, 234).setColumnWidth(1, 234);

    files.forEach(function (file, i) {
      var line = table.getCell(Math.floor(i / 2), i % 2).getChild(0).asParagraph();
      line.setAlignment(DocumentApp.HorizontalAlignment.CENTER);
      try {
        var image = line.appendInlineImage(file.getBlob());
        var width = image.getWidth();
        var height = image.getHeight();
        var scale = Math.min(1, 220 / width, 165 / height);
        image.setWidth(Math.round(width * scale)).setHeight(Math.round(height * scale));
      } catch (e) {
        failed++;
      }
    });
  }

  var note = !files.length ? missing('photos')
    : failed ? missing(failed + ' photo(s) could not be added')
    : files.length < MIN_PHOTOS ? missing('at least ' + MIN_PHOTOS + ' photos') : '';
  replaceToken_(paragraph, 'PHOTOS', note);
  if (files.length) removeBlankLines_(body, body.getChildIndex(paragraph) + 1);
}

function removeSpareRows_(body) {
  body.getTables().forEach(function (table) {
    for (var r = table.getNumRows() - 1; r >= 0; r--) {
      if (/^\s*\d+[.)]\s*$/.test(table.getRow(r).getText())) table.removeRow(r);
    }
  });
}

/** The template has blank lines before the signatures. Photos take their place. */
function removeBlankLines_(body, index) {
  while (index < body.getNumChildren() - 1) {
    var child = body.getChild(index);
    if (child.getType() !== DocumentApp.ElementType.PARAGRAPH) return;
    var paragraph = child.asParagraph();
    if (paragraph.getText().trim() !== '' || paragraph.getNumChildren() > 1 ||
        paragraph.getPositionedImages().length) return;
    var next = body.getChild(index + 1);
    if (next.getType() === DocumentApp.ElementType.PARAGRAPH &&
        next.asParagraph().getText().trim() !== '') return; // keep one gap
    paragraph.removeFromParent();
  }
}

function highlightMissing_(body) {
  var pattern = '\\[(MISSING|CHECK LINE)[^\\]]*\\]';
  var found = body.findText(pattern);
  while (found) {
    found.getElement().asText().setBackgroundColor(
      found.getStartOffset(), found.getEndOffsetInclusive(), '#ffff00');
    found = body.findText(pattern, found);
  }
}
