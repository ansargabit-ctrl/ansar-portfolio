// Day race / night race: the light sections (hero, terminal, garage, finish) switch to a dark palette.
// The choice is remembered; the <head> applies it before the first paint so there's no flash.
(function () {
  const root = document.documentElement, btn = document.getElementById("race");
  if (!btn) return;
  const label = btn.querySelector("span");
  const isNight = () => root.dataset.race === "night";
  function apply(night, save) {
    if (night) root.dataset.race = "night"; else delete root.dataset.race;
    label.textContent = night ? "NIGHT" : "DAY";
    btn.setAttribute("aria-pressed", night);
    btn.setAttribute("aria-label", night ? "Switch to day race" : "Switch to night race");
    if (window.PF && PF.onRace) PF.onRace(night); // portrait colours + pixel bands (index.html)
    if (save) try { localStorage.setItem("pf-race", night ? "night" : "day"); } catch (e) {}
  }
  apply(isNight(), false);
  btn.addEventListener("click", () => {
    const next = !isNight();
    if (!document.startViewTransition || window.__lite) return apply(next, true);
    const r = btn.getBoundingClientRect();
    root.style.setProperty("--rx", r.left + r.width / 2 + "px"); root.style.setProperty("--ry", r.top + r.height / 2 + "px");
    root.classList.add("vt-race");
    const vt = document.startViewTransition(() => apply(next, true));
    vt.finished.finally(() => root.classList.remove("vt-race"));
  });
})();
