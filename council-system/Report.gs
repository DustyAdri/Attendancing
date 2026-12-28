/**
 * Report.gs - fills a copy of the report template and saves it in the event folder.
 * It adds no signatures and sends nothing to anyone.
 */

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
  var photos = copyPhotos_(given.photos, folder);
  var report = buildReport(event, given, photos.images.length);
  var gaps = report.missingList.concat(photos.problems);

  var stamp = Utilities.formatDate(new Date(), TIME_ZONE, 'yyyy-MM-dd HHmm');
  var copy = template.makeCopy(
    'Post-Activity Report - ' + event['Event Title'] + ' (' + stamp + ')', folder);
  var doc = DocumentApp.openById(copy.getId());
  var body = doc.getBody();
  body.setMarginTop(36); // 0.5 inch (72 points = 1 inch)

  report.tables.forEach(function (table) { fillRows_(body, table.tokens, table.rows); });
  Object.keys(report.text).forEach(function (token) {
    replaceToken_(body, token, report.text[token]);
  });
  removeSpareRows_(body);
  insertPhotos_(body, photos.images);
  highlightMissing_(body);
  doc.saveAndClose();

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

/** Replaces {{TOKEN}} and keeps the text style of the template. */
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

/** Copies the template row once for each item, then removes the template row. */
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

/** Copies uploaded photos into "Photos" inside the event folder. */
function copyPhotos_(fileIds, eventFolder) {
  var result = { images: [], problems: [] };
  if (!fileIds.length) return result;
  var found = eventFolder.getFoldersByName('Photos');
  var folder = found.hasNext() ? found.next() : eventFolder.createFolder('Photos');

  fileIds.forEach(function (id) {
    try {
      var file = DriveApp.getFileById(id);
      var name = id.slice(0, 6) + ' ' + file.getName();
      var existing = folder.getFilesByName(name);
      var copy = existing.hasNext() ? existing.next() : file.makeCopy(name, folder);
      if (/^image\/(jpeg|png|gif)$/.test(copy.getMimeType())) {
        result.images.push(copy);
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
  var index = body.getChildIndex(paragraph);
  var failed = 0;
  var added = 0;

  files.forEach(function (file) {
    try {
      var image = body.insertImage(index + added, file.getBlob());
      var width = image.getWidth();
      var height = image.getHeight();
      var scale = Math.min(1, 450 / width, 320 / height);
      image.setWidth(Math.round(width * scale)).setHeight(Math.round(height * scale));
      added++;
    } catch (e) {
      failed++;
    }
  });

  var note = !files.length ? missing('photos')
    : failed ? missing(failed + ' photo(s) could not be added') : '';
  replaceToken_(paragraph, 'PHOTOS', note);
  if (added) removeBlankLines_(body, body.getChildIndex(paragraph) + 1);
}

/** Removes template rows left with only a number, such as "2)" or "3)". */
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
