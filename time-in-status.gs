// Jira status history -> the "History" tab. Free; runs in your own Google account.
// Change the JQL to your project. Open issues plus anything finished in the last 90 days
// (statusCategoryChangedDate, not resolved: many workflows never set a resolution):
const JQL = 'project = ABC AND (statusCategory != Done OR statusCategoryChangedDate >= -90d) ORDER BY created DESC';
const MAX_ISSUES = 300; // about one Jira call per issue; keeps a run well inside Apps Script's 6-minute limit

function onOpen() {
  SpreadsheetApp.getUi().createMenu('Jira history')
    .addItem('Set up', 'setup')
    .addItem('Refresh', 'refreshHistory')
    .addToUi();
}

// Saves your site, email and API token in your own user properties (not in the script, not visible to other editors).
function setup() {
  const ui = SpreadsheetApp.getUi();
  const questions = [
    ['SITE', 'Your Jira site, for example yourcompany.atlassian.net'],
    ['EMAIL', 'The email of your Atlassian account'],
    ['TOKEN', 'Your Atlassian API token'],
  ];
  for (const [key, question] of questions) {
    const answer = ui.prompt(question, ui.ButtonSet.OK_CANCEL);
    if (answer.getSelectedButton() !== ui.Button.OK) return;
    PropertiesService.getUserProperties().setProperty(key, answer.getResponseText().trim());
  }
  ui.alert('Saved. Now choose Jira history > Refresh.');
}

function jira(path) {
  const p = PropertiesService.getUserProperties();
  const site = p.getProperty('SITE').replace(/^https?:\/\//, '').replace(/\/+$/, '');
  const auth = Utilities.base64Encode(p.getProperty('EMAIL') + ':' + p.getProperty('TOKEN'));
  const res = UrlFetchApp.fetch('https://' + site + path, {
    headers: { Authorization: 'Basic ' + auth, Accept: 'application/json' },
    muteHttpExceptions: true,
  });
  if (res.getResponseCode() !== 200) {
    throw new Error('Jira answered ' + res.getResponseCode() + ': ' + res.getContentText().slice(0, 300));
  }
  return JSON.parse(res.getContentText());
}

// Jira sends "2026-11-05T10:15:32.123+0000"; JavaScript wants "+00:00".
function toDate(s) {
  return new Date(s.replace(/([+-]\d{2})(\d{2})$/, '$1:$2'));
}

function refreshHistory() {
  // 1. The issues, 100 per page.
  const issues = [];
  let next = '';
  do {
    const page = jira('/rest/api/3/search/jql?jql=' + encodeURIComponent(JQL) +
      '&fields=issuetype,status,created&maxResults=100' + (next ? '&nextPageToken=' + encodeURIComponent(next) : ''));
    issues.push(...page.issues);
    next = page.nextPageToken;
  } while (next && issues.length < MAX_ISSUES);

  // 2. Each issue's status changes, oldest first, turned into one row per stay in a status.
  const rows = [];
  for (const issue of issues.slice(0, MAX_ISSUES)) {
    const changes = [];
    let startAt = 0;
    let log;
    do {
      log = jira('/rest/api/3/issue/' + issue.key + '/changelog?startAt=' + startAt + '&maxResults=100');
      for (const h of log.values) {
        for (const item of h.items) {
          if (item.field === 'status') changes.push({ at: toDate(h.created), from: item.fromString, to: item.toString });
        }
      }
      startAt += log.values.length;
    } while (!log.isLast && log.values.length > 0);
    changes.sort((a, b) => a.at - b.at);

    const type = issue.fields.issuetype.name;
    let status = changes.length ? changes[0].from : issue.fields.status.name;
    let entered = toDate(issue.fields.created);
    for (const c of changes) {
      rows.push([issue.key, type, status, entered, c.at]);
      status = c.to;
      entered = c.at;
    }
    // Where it is now, with no "Left" yet. Finished issues (any status in the Done category, whatever
    // it's called) get no open row, so their time doesn't keep growing.
    if (issue.fields.status.statusCategory.key !== 'done') rows.push([issue.key, type, status, entered, '']);
  }

  // 3. Rewrite the History tab. Other tabs that point at it keep working.
  const book = SpreadsheetApp.getActive();
  const sheet = book.getSheetByName('History') || book.insertSheet('History');
  sheet.clearContents();
  sheet.getRange(1, 1, 1, 5).setValues([['Key', 'Type', 'Status', 'Entered', 'Left']]);
  if (rows.length) sheet.getRange(2, 1, rows.length, 5).setValues(rows);
  sheet.getRange('D:E').setNumberFormat('yyyy-mm-dd hh:mm');
}
