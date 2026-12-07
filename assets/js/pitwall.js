// Pit wall: GitHub heatmap (build-time data + a live refresh), Taraz clock, and the copy-email button.
(function () {
  const $ = (s) => document.querySelector(s);
  const heat = $("#heat");
  const USER = "ansargabit-ctrl";

  /* ---------- contribution heatmap from assets/data/github.json ---------- */
  if (heat) fetch("assets/data/github.json").then((r) => r.json()).then((d) => {
    const start = new Date(d.first + "T00:00:00Z"), frag = document.createDocumentFragment();
    const lvl = (n) => (n === 0 ? 0 : n <= 2 ? 1 : n <= 4 ? 2 : n <= 7 ? 3 : 4);
    d.counts.forEach((n, i) => {
      const day = new Date(start.getTime() + i * 864e5), cell = document.createElement("i");
      cell.dataset.l = lvl(n); cell.title = `${day.toISOString().slice(0, 10)}: ${n} contribution${n === 1 ? "" : "s"}`;
      frag.appendChild(cell);
    });
    heat.appendChild(frag);
    $("#ghTotal").textContent = d.total; $("#ghRepos").textContent = d.repos;
  }).catch(() => {});

  /* ---------- live: repo count and the latest push (public API, no token) ---------- */
  const ago = (t) => { const m = Math.round((Date.now() - new Date(t)) / 6e4); return m < 60 ? `${m}m ago` : m < 1440 ? `${Math.round(m / 60)}h ago` : `${Math.round(m / 1440)}d ago`; };
  fetch(`https://api.github.com/users/${USER}`).then((r) => (r.ok ? r.json() : null)).then((u) => { if (u && u.public_repos) $("#ghRepos").textContent = u.public_repos; }).catch(() => {});
  fetch(`https://api.github.com/users/${USER}/events/public?per_page=30`).then((r) => (r.ok ? r.json() : [])).then((ev) => {
    const push = ev.find((e) => e.type === "PushEvent");
    if (push) $("#ghLast").textContent = `${push.repo.name.split("/")[1]} · ${ago(push.created_at)}`;
  }).catch(() => {});

  /* ---------- Taraz local time (Kazakhstan is UTC+5) ---------- */
  const clock = $("#clock"), status = $("#clockS");
  function tick() {
    const d = new Date(Date.now() + 5 * 3600e3), h = d.getUTCHours(), m = d.getUTCMinutes();
    clock.textContent = `${String(h).padStart(2, "0")}:${String(m).padStart(2, "0")}`;
    status.textContent = h < 5 ? "Probably asleep." : h < 8 ? "Fajr, then coffee." : h < 14 ? "At college." : h < 19 ? "Writing Go." : "Shipping side projects.";
  }
  if (clock) { tick(); setInterval(() => { if (!document.hidden) tick(); }, 15000); }

  /* ---------- finish-line banner only moves while it's on screen ---------- */
  const mq = $(".fin-mq");
  if (mq) new IntersectionObserver((es) => mq.classList.toggle("run", es[0].isIntersecting)).observe(mq);

  /* ---------- finish line: copy the email ---------- */
  const mail = $("#mail");
  if (mail) mail.addEventListener("click", async () => {
    const s = mail.querySelector(".m-s"), addr = mail.dataset.mail;
    try { await navigator.clipboard.writeText(addr); s.textContent = "COPIED ✓"; }
    catch (e) { location.href = "mailto:" + addr; return; }
    setTimeout(() => (s.textContent = "CLICK TO COPY"), 1800);
  });
})();
