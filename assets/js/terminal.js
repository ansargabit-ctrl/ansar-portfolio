// Interactive terminal in the "From the terminal" section.
// The Go struct types itself first (inline script), then a prompt appears and visitors can type commands.
(function () {
  const term = document.querySelector(".term");
  if (!term) return;
  const body = term.querySelector(".tbody"), out = term.querySelector("#tout"), line = term.querySelector(".tline"), input = term.querySelector("#tin");
  const esc = (s) => s.replace(/[&<>]/g, (c) => ({ "&": "&amp;", "<": "&lt;", ">": "&gt;" }[c]));
  const hist = []; let hi = 0;

  const PROJECTS = { // [name, line, case page, link, built with AI]
    geekflea: ["Geek Flea", "Marketplace API in Go: JWT auth, users, adverts, CI.", null, "https://github.com/ansargabit-ctrl/geek-flea"],
    minithreads: ["Mini Threads", "Social app: feed, posts, follows. React + Express + Postgres.", null, "https://github.com/ansargabit-ctrl/mini-threads-or-instagram"],
    marketplace: ["Marketplace API", "Express + Postgres, JWT, roles, uploads, Swagger.", null, "https://github.com/ansargabit-ctrl/greek-marketplace-api"],
    notes: ["Notes", "Go REST API + React TS frontend.", null, "https://github.com/ansargabit-ctrl/notes-backend"],
    expense: ["Expense Tracker", "Full-stack TypeScript with JWT.", null, "https://github.com/ansargabit-ctrl/expense-tracker-full-stack"],
    countries: ["REST Countries", "React app: search every country, add your own flag.", null, "https://rest-countries-with-react-advanced.vercel.app"],
    kiln: ["Kiln", "Ceramics store. Next.js 15, Neon Postgres.", "case/kiln.html", "https://kiln-store.vercel.app", 1],
    talda: ["Talda", "Curriculum analytics for methodologists. Hackathon MVP.", "case/talda.html", "https://talda-mvp.vercel.app", 1],
    jarvis: ["Jarvis", "My AI assistant on Telegram.", "case/jarvis.html", null, 1],
    smartstock: ["SmartStock", "Purchasing planner for small shops, Gmail sync, local AI.", null, "https://github.com/ansargabit-ctrl/smartstock-mvp", 1],
    land: ["Land Monitoring", "Telegram bot + inspector map. Hackathon MVP.", null, "https://github.com/ansargabit-ctrl/lannd-monitoring-mvp", 1],
    samgau: ["Samgau Stroy", "Bilingual site for a construction group.", null, "https://samgay-stroy.vercel.app", 1],
  };
  const FILES = {
    "season.log": [
      "02.26  lights out ......... first commit, WorldSkills selection",
      "04.26  full stack ......... auth, marketplace API, threads clone",
      "07.26  first client ....... Samgau Stroy Group",
      "09.26  an app a day ....... 19 repos in 30 days",
      "10.26  node -> go ......... switched on purpose",
      "11.26  hackathons ......... Talda, Säikes AI, Ustaz Twin",
      "now    jarvis mode ........ an AI that runs my day",
    ],
    "stack.txt": ["go  typescript  react  next.js  nestjs  express", "postgres  neon  supabase  docker  vercel", "python  fastapi  luau  claude code"],
    "contact.txt": ["github     github.com/ansargabit-ctrl", "instagram  @sumrakdev", "telegram   t.me/sumrakcode"],
    "secrets.env": ["nice try."],
  };

  const print = (html, cls = "") => { const d = document.createElement("div"); d.className = "o " + cls; d.innerHTML = html; out.appendChild(d); body.scrollTop = body.scrollHeight; };
  const link = (href, text) => `<a href="${href}" ${href.startsWith("http") ? 'target="_blank" rel="noopener"' : ""}>${text}</a>`;
  const typeOut = async (lines, cls) => { for (const l of lines) { print(l, cls); await new Promise((r) => setTimeout(r, 28)); } };

  const CMDS = {
    help: () => typeOut([
      '<span class="t">whoami</span>      who is this', '<span class="t">projects</span>    things I shipped (try <span class="t">open kiln</span>)',
      '<span class="t">stack</span>       what I build with', '<span class="t">ls</span> / <span class="t">cat</span>    read files',
      '<span class="t">season</span>      the 2026 season', '<span class="t">contact</span>     find me', '<span class="t">neofetch</span>    system info',
      '<span class="t">play</span>        a tiny game', '<span class="t">ascii</span>       toggle ascii mode', '<span class="t">sound</span>       toggle sound', '<span class="t">clear</span>       clean up',
    ]),
    whoami: () => typeOut(["ansar gabit — full-stack / go developer from kazakhstan.", "self-taught. started 2026 with one html page.", "now: go services, worldskills 2026, hackathon mvps."]),
    projects: () => typeOut(["<b>hand-coded</b>"].concat(Object.entries(PROJECTS).filter(([, p]) => !p[4]).map(([k, p]) => `  <span class="t">${k.padEnd(12)}</span>${esc(p[1])}`), ["<b>built with ai</b>"], Object.entries(PROJECTS).filter(([, p]) => p[4]).map(([k, p]) => `  <span class="t">${k.padEnd(12)}</span>${esc(p[1])}`), ['<span class="c">open &lt;name&gt; to see one</span>'])),
    open: (a) => {
      const p = PROJECTS[(a[0] || "").toLowerCase()];
      if (!p) return print(`open: no project "${esc(a[0] || "")}". try <span class="t">projects</span>`, "err");
      const [name, , cs, live] = p;
      print(`opening ${esc(name)}…`);
      setTimeout(() => { if (cs) window.PF && PF.go ? PF.go(cs) : (location.href = cs); else window.open(live, "_blank", "noopener"); }, 450);
    },
    stack: () => typeOut(FILES["stack.txt"]),
    season: () => typeOut(FILES["season.log"]),
    contact: () => typeOut([`github     ${link("https://github.com/ansargabit-ctrl", "github.com/ansargabit-ctrl")}`, `instagram  ${link("https://instagram.com/sumrakdev", "@sumrakdev")}`, `telegram   ${link("https://t.me/sumrakcode", "t.me/sumrakcode")}`]),
    ls: () => print(Object.keys(FILES).map((f) => `<span class="${f.endsWith(".env") ? "s" : "t"}">${f}</span>`).join("   ")),
    cat: (a) => { const f = FILES[a[0]]; if (!f) return print(`cat: ${esc(a[0] || "")}: no such file`, "err"); typeOut(f.map(esc)); },
    pwd: () => print("/home/ansar/portfolio"),
    cd: () => print("you're already where the good stuff is."),
    date: () => print(new Date().toString()),
    echo: (a) => print(esc(a.join(" "))),
    history: () => typeOut(hist.map((h, i) => `${String(i + 1).padStart(3)}  ${esc(h)}`)),
    neofetch: () => typeOut([
      '<span class="t">   ▄▀▀▄   </span> <b>ansar</b>@<b>season-2026</b>',
      '<span class="t">  █▄▄▄▄█  </span> os:      kazakhstan x86_64',
      '<span class="t">  █    █  </span> shell:   go 1.23 / node 22',
      '<span class="t">          </span> uptime:  10 months of code',
      '<span class="t">   .GO    </span> repos:   60+',
      '<span class="t">          </span> editor:  vs code + claude code',
      '<span class="t">          </span> status:  <span class="t">open to collabs</span>',
    ]),
    sudo: (a) => a.join(" ").toLowerCase().startsWith("hire") ? typeOut(["[sudo] password for recruiter: ********", '<span class="t">access granted.</span> sending offer to ansar…', `just kidding — ${link("https://t.me/sumrakcode", "message me on telegram")} 🙂`]) : print("ansar is not in the sudoers file. this incident will be reported.", "err"),
    rm: (a) => a.join(" ").includes("-rf") ? (print("deleting everything…", "err"), glitch()) : print("rm: missing operand", "err"),
    play: () => { print("starting… arrows / A D to steer, esc to quit"); setTimeout(() => window.PF && PF.game && PF.game(), 300); },
    ascii: () => { const on = document.documentElement.classList.toggle("ascii-mode"); print(`ascii mode ${on ? "on" : "off"}`); },
    sound: () => { const on = window.PF && PF.sound && PF.sound.toggle(); print(`sound ${on ? "on" : "off"}`); },
    exit: () => print("there's no escape. scroll down instead ↓"),
    clear: () => { out.innerHTML = ""; },
    vim: () => print("you are now trapped. (just kidding, type clear)"),
    git: (a) => a[0] === "log" ? typeOut(["commit 61 (HEAD -> main)  ship the portfolio", "commit 42  an app a day", "commit 1   hello world"]) : print("git: try <span class=\"t\">git log</span>"),
  };
  CMDS.ll = CMDS.ls; CMDS.cls = CMDS.clear; CMDS["?"] = CMDS.help; CMDS.hire = () => CMDS.sudo(["hire"]);

  function glitch() {
    document.documentElement.classList.add("rmrf");
    setTimeout(() => { document.documentElement.classList.remove("rmrf"); print('<span class="t">just kidding. everything is fine.</span>'); }, 1600);
  }

  function run(raw) {
    const cmd = raw.trim(); if (!cmd) return;
    print(`<span class="p">ansar@season:~$</span> ${esc(cmd)}`, "echo");
    hist.push(cmd); hi = hist.length;
    const [name, ...args] = cmd.split(/\s+/);
    const fn = CMDS[name.toLowerCase()];
    fn ? fn(args) : print(`command not found: ${esc(name)}. type <span class="t">help</span>`, "err");
    window.PF && PF.sound && PF.sound.tick();
  }

  input.addEventListener("keydown", (e) => {
    if (e.key === "Enter") { run(input.value); input.value = ""; }
    else if (e.key === "ArrowUp") { if (hi > 0) input.value = hist[--hi]; e.preventDefault(); }
    else if (e.key === "ArrowDown") { hi = Math.min(hist.length, hi + 1); input.value = hist[hi] || ""; e.preventDefault(); }
    else if (e.key === "Tab") { // complete commands, then project / file names
      e.preventDefault();
      const parts = input.value.split(/\s+/), last = parts[parts.length - 1].toLowerCase();
      const pool = parts.length === 1 ? Object.keys(CMDS) : parts[0] === "open" ? Object.keys(PROJECTS) : Object.keys(FILES);
      const hit = pool.filter((k) => k.startsWith(last));
      if (hit.length === 1) { parts[parts.length - 1] = hit[0]; input.value = parts.join(" ") + " "; }
      else if (hit.length > 1) print(hit.join("   "), "c");
    }
    e.stopPropagation(); // keep the page's own key handlers (intro skip, konami) out of it
  });
  term.addEventListener("click", () => { if (!line.hidden) input.focus({ preventScroll: true }); });

  // the prompt shows once the intro struct has finished typing
  window.PF = window.PF || {};
  PF.terminalReady = () => {
    if (!line.hidden) return;
    line.hidden = false;
    print('<span class="c">// type <span class="t">help</span> and press enter</span>');
  };
})();
