# Alumni Atlas

A small, static alumni directory built with HTML, CSS, and vanilla JavaScript. The department Google Sheets are the source of truth; the page fetches their published CSV feeds on page load and every five minutes. Use the Refresh button to request an update immediately.

## Run locally

Open `index.html` in a browser to explore the built-in sample directory. To test live Google Sheets data, serve the folder over HTTP (for example, `python3 -m http.server 8000`) and open `http://localhost:8000`. Static hosting such as GitHub Pages also works. The included `_headers` file applies security headers on Netlify and Cloudflare Pages; other hosts need equivalent response-header configuration in their hosting settings.

## Connect Google Sheets

1. Link the Google Form to a response spreadsheet. Organize alumni into one tab per department, with a header row on each tab.
2. In Google Sheets, choose **File → Share → Publish to web**. Select a department tab and **Comma-separated values (.csv)**, then publish. This creates a public read-only feed. Do not publish private alumni details: the data and feed URL are readable by site visitors and anyone who obtains the feed URL.
3. Paste each published feed URL into its department's `spreadsheetUrl` in `config.js`. Published-to-web links ending in `/pub?output=csv` should be pasted as-is. A normal sheet URL with a `gid` is converted to a CSV export URL automatically.
4. Update department names and colors in `config.js` to match the tabs. The CSV's Department field can be omitted: the configured department name will be used.

The app recognizes common header variants including `Name`, `Full Name`, `Email Address`, `Department`, `Major`, `Graduation Year`, `Class Year`, `Company`, `Job Title`, `Location`, and `LinkedIn`. Names and departments are needed for useful directory rows; all other fields can be blank. One row is treated as one alumnus. If testing from your computer, serve the folder over HTTP instead of opening `index.html` directly: browsers often block cross-origin sheet requests from `file://` pages.

## Important privacy note

Publishing a Google Sheet makes its contents accessible to anyone who can reach the published feed. Only publish directory fields that alumni agreed to share. Do not publish phone numbers, private addresses, or other sensitive information. The directory has no sign-in or access control. For a private directory, keep the sheet unpublished and serve data through a secured backend (for example, Google Apps Script with authorization or a database/API behind authentication).

## Deployment security headers

The `_headers` file sets a restrictive Content Security Policy and common browser security headers for Netlify and Cloudflare Pages. Verify the deployed response headers in the browser's Network panel because local `python3 -m http.server` does not apply `_headers`. For other static hosts, configure equivalent headers in that host's dashboard or configuration. Use HTTPS for the deployed site.

## Files

- `index.html` — directory structure and setup dialog
- `styles.css` — responsive visual design
- `app.js` — CSV loading, search, filters, sorting, and pagination
- `runtime.js` — startup and runtime error display
- `config.js` — department names, CSV URLs, and refresh interval
- `_headers` — response security headers for supported static hosts
- `README.md` — local run and Sheets setup instructions
