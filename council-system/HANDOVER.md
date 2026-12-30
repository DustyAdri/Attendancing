# CISCO Post-Activity Report system - Handover Guide

For the Computer and Information Sciences Council (CISCO).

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
   - Make four script files named `Logic`, `Setup`, `Events`, `Report`.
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
- Use an **even** number (4, 6, 8 or 10). **This is the Secretary's job to check.**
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

## Each new school year

In the **School Days** tab, add the new school days under the old ones, one date per cell.
If the dates are not there, the Due Date column says "No calendar for this date".

## If something goes wrong

| Problem | What to do |
|---|---|
| No CISCO menu | Reload the Sheet. |
| "The template is still a Word file" | Do set up step 4 again and use the Google Docs link. |
| Photos are always missing | Read the reason in the message. The question type must be **File upload**, in the form linked in **Settings**. Send a new answer after adding it. |
| Head's answers do not show | The Event ID must match. Do not rename form questions or Sheet column titles. |
| Photo not added | Use JPG or PNG. iPhone HEIC photos must be added by hand. |

## Privacy

The Sheet and folders hold names, phone numbers and photos of students.
Share them only with officers and advisers who need them.
