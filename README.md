# Jira to Google Sheets: free Apps Script examples

Small Google Apps Script files that pull Jira Cloud data into Google Sheets. Free to use and change (MIT).
Each one comes from a step-by-step guide that explains the setup, the limits and the formulas to use afterwards.

| Script | What it does | Guide |
|---|---|---|
| `time-in-status.gs` | Writes each issue's status history to a sheet, so you can total hours per status | [Jira time in status without a plugin](https://volutiontechnology.com/apps/reportwell/guides/jira-time-in-status-google-sheets/) |
| `export-description.gs` | Exports issues with the Description field as text | [Export Jira issues with description](https://volutiontechnology.com/apps/reportwell/guides/export-jira-description-google-sheets/) |
| `combine-sites.gs` | Pulls issues from several Jira Cloud sites into one spreadsheet, one tab per site | [Combine Jira reports from several sites](https://volutiontechnology.com/apps/reportwell/guides/combine-jira-sites-google-sheets/) |

## How to use one
1. In your spreadsheet open **Extensions > Apps Script** and paste the file.
2. Give it your Jira site URL, email and API token the way its guide shows. Every script keeps the token in Apps Script properties, never in the code or the sheet.
3. Run it once and allow access. Add a time-driven trigger if you want it on a schedule.

## Good to know
- The scripts use Jira's current search endpoint (`/search/jql`). The old `/rest/api/3/search` has been removed.
- Atlassian API tokens expire (1 to 365 days). Put the date in your calendar.
- One Apps Script run can last at most 6 minutes, so keep the JQL bounded.
- Last checked 28 Nov 2026: each script's Jira calls and the rows it writes, against a Jira Cloud test site (one software project and one service project).
- All the free ways to get Jira into Sheets, compared: [Jira to Google Sheets](https://volutiontechnology.com/apps/reportwell/guides/jira-to-google-sheets/)

Made by [Volution Technology](https://volutiontechnology.com/). We also make [Reportwell for Jira](https://volutiontechnology.com/apps/reportwell/), a Google Sheets add-on that runs the schedule for you and emails you when a refresh fails. These scripts work without it. Written with AI assistance. Not affiliated with Atlassian or Google.
