// Extensions > Apps Script. Fill in the three lines below, then run exportWithDescription.
// Store your API token under Project Settings > Script Properties as JIRA_TOKEN.
const SITE = 'https://your-site.atlassian.net';
const EMAIL = 'you@example.com';
const JQL = 'project = ABC AND statusCategory != Done ORDER BY updated DESC';

function exportWithDescription() {
  const token = PropertiesService.getScriptProperties().getProperty('JIRA_TOKEN');
  const headers = { Authorization: 'Basic ' + Utilities.base64Encode(EMAIL + ':' + token) };
  const asText = (s) => (/^[=+\-@]/.test(s) ? "'" + s : s).slice(0, 50000);
  const rows = [['Key', 'Summary', 'Status', 'Description']];
  let pageToken = '';
  do {
    const url = SITE + '/rest/api/2/search/jql?maxResults=100&fields=summary,status,description' +
      '&jql=' + encodeURIComponent(JQL) +
      (pageToken ? '&nextPageToken=' + encodeURIComponent(pageToken) : '');
    const res = UrlFetchApp.fetch(url, { headers, muteHttpExceptions: true });
    if (res.getResponseCode() !== 200) {
      throw new Error('Jira said ' + res.getResponseCode() + ': ' + res.getContentText().slice(0, 300));
    }
    const data = JSON.parse(res.getContentText());
    for (const issue of data.issues) {
      const f = issue.fields;
      rows.push([issue.key, asText(f.summary || ''), f.status ? f.status.name : '', asText(f.description || '')]);
    }
    pageToken = data.nextPageToken || '';
  } while (pageToken);
  const ss = SpreadsheetApp.getActive();
  const sheet = ss.getSheetByName('Issues') || ss.insertSheet('Issues');
  sheet.clearContents();
  sheet.getRange(1, 1, rows.length, rows[0].length).setValues(rows);
}
