# Course-based Google Sheets demo data

All records in `course-demo-sheets/` are fictional. Each CSV is one course tab with three sample alumni. The sample courses are:

- **Computer Science:** BCA, BSc Computer Science, MSc Computer Science
- **Business:** B.Com, BBA, MBA
- **Design:** B.Des Communication Design, BSc User Experience Design, M.Des

## Make the department workbooks

Create three Google spreadsheets, one per department. In each spreadsheet, import the three matching CSV files from `course-demo-sheets/` as separate tabs. Name each tab to match its course (for example `B.Com`). The files include the headers `Name`, `Email`, `Department`, `Course`, `Graduation Year`, `Company`, `Job Title`, `Location`, and `LinkedIn`.

In Google Sheets, use **File → Import → Upload** for each CSV and choose **Insert new sheet(s)**. This keeps the three course tabs in the same department spreadsheet.

## Connect one spreadsheet per department

Publish the **whole spreadsheet** for each department once using **File → Share → Publish to web**. Copy that department's published link into its `spreadsheetUrl` in `config.js`.

The app also needs each course tab's `gid` so it can read every tab in that published spreadsheet. Select a course tab in the Google Sheets editor and copy the number after `gid=` in the address bar. Put that number in the matching course entry in `config.js`. Repeat for each course tab. This uses one published link per department, not a separate published link per course. A blank gid means the course tab is listed in the sidebar but its rows cannot load yet; the page now shows which gids are missing.

Click **Refresh now** after editing the published sheet to load its latest rows. Departments and their courses appear nested in the sidebar, and the table shows Course in its own column.

All email addresses use `example.com`, and every record is invented demo data. Published Google Sheets are visible to anyone with the link, so replace these rows with approved information before using real alumni data.
