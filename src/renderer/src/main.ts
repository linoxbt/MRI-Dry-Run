// --recorder opens the G1 recorder (spec section 9). Anything else opens the app.
// Both screens share element ids, so the one not in use is removed first.
const hash = location.hash;
if ((hash === "#recorder" || hash === "#made-up") && "dryrun" in window) {
  document.getElementById("app")!.remove();
  document.getElementById("rec")!.hidden = false;
  void import("./recorder");
} else {
  document.getElementById("rec")!.remove();
  import("./app")
    .then((m) => m.startApp())
    .catch(() => {
      document.getElementById("say")!.textContent =
        "The app could not load. Close it and open it again.";
    });
}
