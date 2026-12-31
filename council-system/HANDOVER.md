# CISCO event paperwork system - Handover Guide

For the Computer and Information Sciences Council (CISCO).

It does two jobs:

- **Before an event:** fills the activity forms (see **Activity forms**).
- **After an event:** fills the post-activity report (see **Every event**).

## Which account should own it?

Use an account that belongs to the **council**, not to one person. Officers change every year.

1. **Best:** a council account on the school domain. Ask OSFA or the school IT office.
2. **If the school cannot give one:** a new Gmail made only for the council.

Whoever owns the account owns the Sheet, the Form, the folders and the photos.
Turn on 2-step verification. Keep the password with the President and the adviser.
If the account is a school account, check that project heads with personal Gmail can
open the form (step 3 below).

## Set up (once, about 20 minutes)

Sign in with the owner account first.

1. **Sheet and scripts**
   - Make a new Google Sheet. Name it "CISCO Events".
   - Click **Extensions > Apps Script**.
   - Make eight script files named `Logic`, `Setup`, `Events`, `Report`, `Requests`,
     `ActivityForms`, `Permits`, `Layout`.
     Copy the text of each `.gs` file in this folder into the file with the same name.
     Delete the empty `Code.gs`. Click Save.
   - Reload the Sheet. A **CISCO** menu appears.
2. Click **CISCO > 1. Set up**. Google asks for permission: choose the owner account
   and allow it. If Google says it has not verified the app, click **Go to CISCO Events (unsafe)**. If you do not see that link, click **Advanced** first.
   This is your own script. Run "1. Set up" again if it stopped after the permission screen.
3. **Form** (open the link in the **Settings** tab)
   - Add a question at the end. Choose type **File upload**. Title it exactly `Photos`.
   - Allow only **Image** files. Allow up to 10 files.
   - Click **Publish** if you see it. In "Responders", choose who can answer.
     If heads use personal Gmail, do not limit it to the school.
4. **Report template**
   - Upload `Report_Template.docx` to Drive. Open it, then **File > Save as Google Docs**.
   - Compare it with your old report: logo, tables, page size (8.5 x 13) and signature lines.
   - Copy the link of the Google Docs version. Paste it in **Settings > Report template link**.

5. **Request form** (open the **Request form link** in **Settings**)
   - Click **Publish** if you see it. In "Responders", choose who can answer.
6. **Permit form** (open the **Permit form link** in **Settings**)
   - **1. Set up** already made this form. You do not need to make it or know any event yet.
     One form works for every event.
   - Add a **File upload** question named `Signed permit`. Make it **required**.
     A script cannot add this kind of question, so do it by hand. Do this **once**.
   - Allow **Image** files only. A PDF cannot be added to the permit document.
   - Click **Publish** if you see it. Students must sign in to Google to upload.
7. **Activity form templates**
   - Upload these to Drive. Open each one, then **File > Save as Google Docs**.
   - Paste each Google Docs link in the matching row of **Settings**:

     | File | Settings row |
     |---|---|
     | `Approval_Form_Template.docx` | Approval Form template link |
     | `AF1_Template.docx` | AF1 template link |
     | `AF2_Template.docx` | AF2 template link |
     | `AF3_Template.docx` | AF3 template link |
     | `AF4_Template.docx` | AF4 template link |
     | `AF5_Template.docx` | AF5 template link |
     | `AF6_Template.docx` | AF6 template link |
     | `AF7_Template.docx` | AF7 template link |
     | `AF8_Template.docx` | AF8 template link |

   - These files have real officer and adviser names, so they are **not** on GitHub.
     Keep them in the council's Drive. Update the names in the Google Docs when officers change.

**If you set up before the activity forms were added:** paste all the scripts again, save,
reload the Sheet, and run **1. Set up** again. It only adds what is missing.

## Other tabs

- **School Days:** a calendar from August to July. Shaded days are school days. The dates
  used for counting are in the list in column AH. To change a day, edit the list, not the
  calendar. Running **1. Set up** draws the calendar again, so do not type notes on this tab.
- **In-Campus** and **Off-Campus:** the same layout as the Secretaries' Task Tracker. Fill
  them by hand. The script does not write in them.
- **Report Responses**, **Request Responses** and **Permit Responses:** the raw form
  answers. **1. Set up** names these tabs. Do not edit them; the script reads the forms.
- In **Events**, **Filing Deadline** is frozen beside the title, so it stays in view.

## Activity forms (before the event)

1. Send the **Request form link** to the project head, or fill it yourself. It asks first if
   the activity is in-campus or off-campus, then shows only the questions needed.
   **Your name** is the Secretary's name.
2. Click **CISCO > 5. Get new activity requests**. The event is added to the **Events** tab,
   with its **Filing Deadline**.
3. Type the **Activity Code** from the tracker.
4. Click a cell in that row, then **CISCO > 6. Make activity forms for the selected event**.
5. Open the event folder. Read every form. Yellow **[MISSING]** text shows what is not there.
6. Print, collect real signatures and file them yourself.

To fix an answer, send the request form again with the **same title and first date**, then run
**5** and **6** again. A blank answer keeps the earlier one.

### Which forms are made

| Activity | Forms |
|---|---|
| Every activity | Approval Form, AF1 |
| Symposium, training or workshop, or off-campus with a speaker | AF2 |
| Sports or strenuous, practices, or off-campus | AF3, AF4 |
| Off-campus | AF5, AF6, AF7, AF8 |

For off-campus events, type these in the request form like this:

- **Persons in charge:** one per line, `name | position or task | contact number`. Include one
  line with the position `Faculty Adviser`.
- **First aid kit:** `name | contact number`
- **First aider:** `name | contact number | certificate expiry` (AF7 has room for two)
- **Hospitals, police, fire:** `name | address | contact number`
- **Orientation:** `venue | date and time`

AF6 dates each program day by counting from the first day, so fill **Last day** in the request
form if the event has more than one day. AF7 and AF8 count students from your list of names.

### Do these by hand

- Insert the speaker's photo into AF2.
- On AF8, the Person-in-charge name, signatures, TIN numbers and notary part stay blank.
- On AF4 and AF5, tick the boxes the script could not tick.
- Attach what the message lists, such as Medical Clearance or First Aider Certification.
- Limits: 60 names on AF3, 3 program days, 5 objectives.

Making the forms again sends the older copies to the Trash, **with any edits you typed in them**.
They are kept once **Submitted On** is filled. **Submitted On** is for the post-activity report
only, so do not fill it when you file the activity forms.

## Signed parents permits

Needed when AF4 is needed. There is nothing new to make for each event.

1. Run **6. Make activity forms**. It writes this event's link in the **Permit Link** column.
2. Send students that link together with the **blank AF4**.
3. Each student prints AF4, has a parent or guardian sign it, and uploads a photo through the
   link. The name must be typed as `Last name, First name`, the same as in the request form.
   They must not change the Event ID.
4. Run **CISCO > 7. Check parents permits of the selected event**. It:
   - moves the photos into the event's **Parents Permits** folder,
   - adds them to **AF4 - Signed Parents Permits**, one per page, in the same order as AF3,
   - lists who has not uploaded yet, and names that are not on the list.
5. Open each photo and **check the signature**. The script cannot tell if a permit is signed.
6. Run **6** again to update the ticks on AF3.

- To remove a wrong permit, put the **photo** in the Trash, then run **7** again.
- A file that is not JPG, PNG or GIF (such as a PDF or iPhone HEIC photo) is listed. Print it
  separately.
- The signed permits are kept in their own document, not inside the blank AF4. Never send
  **AF4 - Signed Parents Permits** to students.

## Use your existing event folders

Event folders are saved as **main folder > 1st Semester or 2nd Semester > MonthYear - Title**,
for example `August2026 - Title`. June and July events go to a **Summer** folder.

To use the folders you already have:

1. Open the folder that holds **1st Semester** and **2nd Semester**, and copy its link.
2. Paste it in **Settings > Main folder link**, replacing the one there.
3. The system account needs **Editor** access to that folder.

If a folder for the event already exists, the name must match exactly or a new one is made.
For a new school year, make a new main folder and paste its link, so the years do not mix.

## Every event

1. In the **Events** tab, type one row: all columns up to Objective 5.
   - Copy the **Activity Code** from the tracker.
   - **Project Head:** for more than one, put `;` between names, for example
     `Ana Cruz; Ben Santos; Carla Reyes`. Up to 16 fit in the signatures.
     Type them here in the Sheet, not in the form. Put the main head first: that name signs
     beside the Secretary.
     **Contact No** is for the main one.
   - Fill **End Date** only if the event lasts more than one day.
2. Click a cell in that row, then **CISCO > 2. Prepare the selected event**.
3. Send the **Form Link** to the project head, with the **Due Date**.
4. After the head answers, click the row, then **CISCO > 3. Make report**.
5. Open the **Report Link**. Yellow **[MISSING]** text shows what is not there.
   - Ask the head to open the same link and send only the missing answers.
     The newest answer for each question is used.
   - Then make the report again. The older report goes to the Trash (see below).
6. When nothing is missing, print it and collect real signatures.
7. Submit it to OSFA yourself. Then type the date in **Submitted On**.

Use **CISCO > 4. Update status of all events** to see what is waiting or overdue.

## Secretary's name

The name typed in **Your name** in the form is printed above the **Secretary** signature line.
So type the Secretary's name there, not the project head's. If someone else answers the form
later, their name replaces it.

In a form made earlier, add this as the question's description yourself.

## Photos

- At least **4** photos are needed. With fewer, the report shows **[MISSING]**.
- Use an **even** number (4, 6, 8 or 10). **This is your job to check.**
  The system does not check it, and an odd photo leaves one empty space.
- Photos are placed two per row.

## Signature rows in the template

The template shows many spare rows such as `{{SIGN_A1}}`. This is normal. Do not delete them.
The finished report keeps only the rows it needs.

## Sending the form again

One form serves all events. Each event only has its own link.

The form does **not** show earlier answers again. When the report is made, the script
combines all the responses for that event:

- **Text answers:** the newest answer to each question wins. A blank one keeps the earlier answer.
- **Photos:** all uploads are added together. A second upload does not replace the first.
  To remove a wrong photo, put it in the Trash, then make the report again.
  If you delete it forever, the report will keep saying "A photo could not be opened".
  You can ignore that message for the photo you removed.

## Storage

- Photos are **moved** into the event's **Photos** folder, so each is stored once.
  The report also has its own copy inside it.
- Only the newest report is kept. The one in **Report Link** goes to the Trash when you make
  a new one, **with any edits you typed in it**. You can restore it for 30 days.
- If **Submitted On** is filled, the old report is not trashed.
- Files in the Trash still use storage until they are deleted.

## Rules the system follows

- **Due date** = 6th school day after the last day of the event. Saturdays count.
- **Filing deadline** = 15 school days before the event (in-campus), or 30 (off-campus and
  fundraising). The day you file counts as one of them.
- **Week-long or semester-long** activities: also no later than the 30th school day after the
  first school day of the semester. The earlier date wins.
- If OSFA marks a report **uncleared**, you have 4 days to send the missing documents.
  The system does not track this.
- It never fills in missing facts, never signs and never submits.

## Test with fake data (do this first)

1. **CISCO > Add a fake test event**, then **2. Prepare**.
   Check: Due Date is **2027-01-14**.
2. Open the Form Link. Answer with fake data, but **leave the rating blank**. For example:
   - Actual participants: `25`
   - Challenges: `Projector was slow | Test it earlier`
   - Income: `Test funds | Fake advance | 1000`
   - Expenses: `OR-001 | Snacks | Fake biscuits | 750`
   - Upload four test pictures.
3. **3. Make report**. Check:
   - Only the rating is missing, in yellow.
   - Total income ₱1,000.00, expenses ₱750.00, balance ₱250.00.
   - The photos are in the report, two per row, and in the event's **Photos** folder.
   - The signatures show your **Your name** answer as Secretary and all three test project heads.
4. Send the form again with only the rating. Make the report again. Nothing is missing.
5. Delete the test row and the test folder when you finish.

### Test the activity forms

1. Open the Request Form. Answer with fake data: **In-campus**, type **Sports / Strenuous**,
   first date **2027-03-20**, speaker **No**. Participants: `Test, Ana` and `Sample, Ben`,
   one per line.
2. **5. Get new activity requests**. Check: the Filing Deadline is **2027-03-02**.
3. Type the Activity Code `TEST-0002`, then run **6**. Check: the event folder has the
   Approval Form, AF1, AF3 and AF4.
4. Open the **Permit Link**. Type `Test, Ana` and upload any harmless picture.
5. Run **7**. Check: 1 of 2 uploaded, and the picture is in **AF4 - Signed Parents Permits**.
6. Delete the test row and the test folder when you finish. Delete the test answers in the forms.

To test the off-campus forms, send the request form again with fake data: **Off-campus**, a new
title, first date **2027-03-20**. The Filing Deadline is **2027-02-10**, and the folder also gets
AF5 to AF8.

## Each new school year

In the **School Days** tab, add the new school days under the old ones in the list in
column AH, one date per cell. Then run **CISCO > 1. Set up** to draw the new year's calendar.
If the dates are not there, the Due Date column says "No calendar for this date".

## If something goes wrong

| Problem | What to do |
|---|---|
| No CISCO menu | Reload the Sheet. |
| "The template is still a Word file" | Do set up step 4 again and use the Google Docs link. |
| Photos are always missing | Read the reason in the message. The question type must be **File upload**, in the form linked in **Settings**. Send a new answer after adding it. |
| Head's answers do not show | The Event ID must match. Do not rename form questions or Sheet column titles. |
| Photo not added | Use JPG or PNG. iPhone HEIC photos must be added by hand. |
| "Paste the ... template link" | Paste that link in **Settings** (set up step 7). |
| "Choose In-campus or Off-campus" | Fill the **Campus** column of that row. |
| A permit does not show | The link must be the one for this event. Run **7** again. |

## Privacy

The Sheet and folders hold names, phone numbers and photos of students.
Share them only with officers and advisers who need them.
Signed parents permits are personal data. Limit who can open the event folders.
