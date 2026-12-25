(() => {
  window.addEventListener("error", event => {
    const box = document.getElementById("runtime-error");
    if (!box) return;
    box.hidden = false;
    box.textContent = "Directory script error: " + (event.message || "The app script did not run") +
      (event.filename ? " (" + event.filename.split("/").pop() + ")" : "");
  });

  window.addEventListener("unhandledrejection", event => {
    const box = document.getElementById("runtime-error");
    if (!box) return;
    box.hidden = false;
    box.textContent = "Directory startup error: " + String(event.reason || "Unknown error");
  });

  window.setTimeout(() => {
    if (document.body.dataset.appStarted) return;
    const box = document.getElementById("runtime-error");
    if (!box) return;
    box.hidden = false;
    box.textContent = "The directory app script did not initialize. Check that app.js loaded without a browser error, then reload this page.";
  }, 2500);
})();
