# Possible Event Paperwork System

A simple system that fills out event paperwork.

It is built with Google Forms, Sheets, Docs, Drive and Apps Script.

## Why I made this

Too much paperwork! 

So I tried to make it simpler: answer a form, and let the system do the repeated filling in. I wanted the paperwork to be easy enough that anyone taking over can breeze through it.

I also made it so we can put more of our attention into planning outings and watching (larping) anime.

## What it does

**Before an event**

- Takes the event details from a Google Form.
- Fills the Approval Form and only the AF forms that the event needs.
- Shows the filing deadline: 15 school days before for in-campus events, 30 for off-campus and fundraising events.
- Collects signed parents permits for off-campus events.

**After an event**

- The project head answers one Google Form with what happened, expenses and photos.
- The system fills the post-activity report and saves it in the event's Drive folder.
- Shows the due date (6 school days after the event) and what is still missing.

School days follow the academic calendar. Saturdays count.

The system never invents facts, adds signatures or submits anything. People check, sign and submit the documents.

## Set up

See the [handover guide](council-system/HANDOVER.md).

The scripts are in [council-system](council-system/). The document templates are not included in this repository because they contain real names.
