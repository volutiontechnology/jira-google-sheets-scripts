// Several Jira Cloud sites -> one tab per site. Free; runs in your own Google account.
// One line per site: the tab to fill, the site address and the JQL for that site.
const SITES = [
  { tab: 'Client A', host: 'client-a.atlassian.net', jql: 'project = ABC AND statusCategory != Done ORDER BY updated DESC' },
  { tab: 'Client B', host: 'client-b.atlassian.net', jql: 'project = XYZ AND statusCategory != Done ORDER BY updated DESC' },
];
const MAX_ROWS = 5000; // per site; keeps a run inside Apps Script's 6-minute limit

function onOpen() {
  SpreadsheetApp.getUi().createMenu('Jira sites')
    .addItem('Set up', 'setup')
    .addItem('Refresh all', 'refreshAll')
    .addToUi();
}

// Asks for the email and API token for each site and saves them in your own user properties
// (not in the script, not visible to other editors). Same Atlassian account on every site? Paste the same token.
function setup() {
  const ui = SpreadsheetApp.getUi();
  const props = PropertiesService.getUserProperties();
  for (const s of SITES) {
    for (const [key, question] of [['EMAIL', 'Atlassian account email for '], ['TOKEN', 'API token for ']]) {
      const answer = ui.prompt(question + s.host, ui.ButtonSet.OK_CANCEL);
      if (answer.getSelectedButton() !== ui.Button.OK) return;
      props.setProperty(key + ' ' + s.host, answer.getResponseText().trim());
    }
  }
  ui.alert('Saved. Now choose Jira sites > Refresh all.');
}

function jira(host, path) {
  const props = PropertiesService.getUserProperties();
  const auth = Utilities.base64Encode(props.getProperty('EMAIL ' + host) + ':' + props.getProperty('TOKEN ' + host));
  const res = UrlFetchApp.fetch('https://' + host + path, {
    headers: { Authorization: 'Basic ' + auth, Accept: 'application/json' },
    muteHttpExceptions: true,
  });
  if (res.getResponseCode() !== 200) {
    throw new Error(host + ' answered ' + res.getResponseCode() + ': ' + res.getContentText().slice(0, 300));
  }
  return JSON.parse(res.getContentText());
}

// Jira sends "2026-11-05T10:15:32.123+0000"; JavaScript wants "+00:00".
function toDate(s) {
  return s ? new Date(s.replace(/([+-]\d{2})(\d{2})$/, '$1:$2')) : '';
}

function refreshAll() {
  const book = SpreadsheetApp.getActive();
  for (const s of SITES) {
    const rows = [];
    let next = '';
    do {
      const page = jira(s.host, '/rest/api/3/search/jql?jql=' + encodeURIComponent(s.jql) +
        '&fields=summary,status,assignee,created,updated&maxResults=100' +
        (next ? '&nextPageToken=' + encodeURIComponent(next) : ''));
      for (const issue of page.issues) {
        const f = issue.fields;
        rows.push([issue.key, f.summary, f.status ? f.status.name : '',
          f.assignee ? f.assignee.displayName : '', toDate(f.created), toDate(f.updated)]);
      }
      next = page.nextPageToken;
    } while (next && rows.length < MAX_ROWS);

    // Rewrite this site's tab. The combined tab that points at it keeps working.
    const sheet = book.getSheetByName(s.tab) || book.insertSheet(s.tab);
    sheet.clearContents();
    sheet.getRange(1, 1, 1, 6).setValues([['Key', 'Summary', 'Status', 'Assignee', 'Created', 'Updated']]);
    if (rows.length) sheet.getRange(2, 1, rows.length, 6).setValues(rows);
    sheet.getRange('E:F').setNumberFormat('yyyy-mm-dd hh:mm');
  }
}
