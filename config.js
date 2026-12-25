/*
 * One published spreadsheet URL per department.
 * Publish the whole document, then select each course tab and copy its gid
 * from the browser address bar (the number after "gid=").
 * The app adds that gid to the published URL to read the corresponding tab.
 */
window.ALUMNI_CONFIG = {
  pageSize: 5,
  refreshIntervalMs: 300000,
  departments: [
    {
      name: "Computer Science",
      spreadsheetUrl: "https://docs.google.com/spreadsheets/d/e/2PACX-1vSMbzAEOtUwq0sBVolxW7TLZVTJfqxbY2poQ6bwYlDlQ3x-F_RRimnrnQoQuQvPkkGlCMh0GXr5ATXv/pub?output=csv",
      color: "violet",
      courses: [
        { name: "BCA", gid: "0" },
        { name: "BSc Computer Science", gid: "512755569" },
        { name: "MSc Computer Science", gid: "1187259199" }
      ]
    },
    {
      name: "Business",
      spreadsheetUrl: "https://docs.google.com/spreadsheets/d/e/2PACX-1vQGySyoQk83sFh0ky60spDp_wI_hM1Z6mlUtSvdNmeTGlXfFxklJGMFis3dfY3-Q7ojZ6hkf1Hs-DOe/pub?output=csv",
      color: "blue",
      courses: [
        { name: "B.Com", gid: "0" },
        { name: "BBA", gid: "1318894500" },
        { name: "MBA", gid: "925004190" }
      ]
    },
    {
      name: "Design",
      spreadsheetUrl: "https://docs.google.com/spreadsheets/d/e/2PACX-1vQxOlJy83fTiLkD6KRoxM9V5ssxun0OVid1q3_yYjpIupg8QYvb7xSNagtbNAGJBVqxrRZkdOLyUR5D/pub?output=csv",
      color: "peach",
      courses: [
        { name: "B.Des Communication Design", gid: "1676464015" },
        { name: "BSc User Experience Design", gid: "0" },
        { name: "M.Des", gid: "423389747" }
      ]
    }
  ]
};
