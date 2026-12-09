# Builds the case-study pages (kiln.html, talda.html, jarvis.html) from one template.
# Run: python case/build.py
import html, os

HERE = os.path.dirname(os.path.abspath(__file__))
FONTS = '<link rel="preconnect" href="https://fonts.googleapis.com"><link href="https://fonts.googleapis.com/css2?family=Permanent+Marker&family=Rubik+Wet+Paint&family=Oswald:wght@500;700&family=Michroma&family=Inter:wght@400;500;600&family=JetBrains+Mono:wght@400;600&display=swap" rel="stylesheet">'
ICON = "data:image/svg+xml,%3Csvg xmlns='http://www.w3.org/2000/svg' viewBox='0 0 64 64'%3E%3Crect width='64' height='64' rx='14' fill='%2307080a'/%3E%3Cpath d='M18 48 30 14h4l12 34h-7l-3-9H24l-3 9zm8-15h10l-5-15z' fill='%23fff'/%3E%3Crect x='44' y='42' width='7' height='7' fill='%2300d7c3'/%3E%3C/svg%3E"

CASES = [
    {
        "slug": "kiln", "title": "Kiln", "accent": "Ceramics store",
        "lead": "A full-stack e-commerce demo for a ceramics studio, built to show a client what a real store with real orders feels like.",
        "meta": [("BUILT", "With AI (Claude Code), directed by me"), ("STACK", "Next.js 15 · Neon Postgres"), ("YEAR", "2026"), ("LIVE", "kiln-store.vercel.app", "https://kiln-store.vercel.app")],
        "shot": ("../assets/work/kiln.webp", "kiln-store.vercel.app"),
        "sections": [
            ("The brief", "<p>A client wanted to see what an online shop for handmade ceramics could look like before committing. Not a mockup: a store you can actually order from, with stock that runs out and an admin who ships orders.</p>"),
            ("What I built", [
                ("Catalog & cart", "Product pages, a cart that survives reloads, a free-shipping threshold, low-stock and sold-out states."),
                ("Safe checkout", "Checkout runs in one database transaction with SELECT … FOR UPDATE. Prices are recomputed on the server and stock can never oversell."),
                ("Admin dashboard", "Revenue KPIs, an order-status workflow where cancelling restocks the items, and inline inventory editing."),
                ("Generated imagery", "Every product image is a generated SVG (shape + glaze + seeded speckle), so it stays crisp at any size."),
            ]),
            ("How it works", """<p>Next.js 15 App Router with server components and server actions, so most of the store renders on the server and mutations never touch a client-side API. Postgres on Neon holds products, orders, order items and newsletter subscribers.</p>
<div class="code"><span class="c">-- checkout, simplified</span>
<span class="k">BEGIN</span>;
<span class="k">SELECT</span> id, price, stock <span class="k">FROM</span> products <span class="k">WHERE</span> id = <span class="k">ANY</span>($1) <span class="k">FOR UPDATE</span>;
<span class="c">-- recompute the total from these rows, never from the client</span>
<span class="k">UPDATE</span> products <span class="k">SET</span> stock = stock - $qty <span class="k">WHERE</span> id = $id <span class="k">AND</span> stock >= $qty;
<span class="k">COMMIT</span>;</div>"""),
        ],
        "stack": ["NEXT.JS 15", "REACT 19", "SERVER ACTIONS", "TYPESCRIPT", "NEON POSTGRES", "VERCEL"],
        "notes": ["Payments are simulated: the order flow is real, the card charge isn't.", "Next step would be Stripe and email receipts."],
    },
    {
        "slug": "talda", "title": "Talda", "accent": "Evidence-based methodology",
        "lead": "Shows which chapter of which textbook, in which language edition, is failing students, and turns that into evidence-backed fixes. Built for the Zhambyl Hub hackathon case “Data-Driven Curriculum”.",
        "meta": [("BUILT", "With AI, for the Zhambyl Hub hackathon"), ("STACK", "FastAPI · Postgres · Gemini"), ("YEAR", "2026"), ("LIVE", "talda-mvp.vercel.app", "https://talda-mvp.vercel.app")],
        "shot": ("../assets/work/talda.webp", "talda-mvp.vercel.app"),
        "sections": [
            ("The problem", "<p>Methodologists see that students fail a topic, but not why. Is it the textbook, the Kazakh translation, a weak earlier topic, or just a village school with fewer hours? Talda answers that from test results.</p>"),
            ("What it does", [
                ("Misconception diagnostics", "Every wrong answer option is linked to a specific mistake, so the app shows why a topic fails, not just that it fails."),
                ("Fair comparison", "Adjusts for city/village, small schools, language and past results, with 95% confidence intervals."),
                ("Language-gap detector", "Finds chapters where the Kazakh edition does much worse than the Russian one: translation or terminology problems."),
                ("Root causes & hours", "Shows which weak earlier topic drags down later ones, and redistributes the same 102 hours for the best expected result."),
                ("AI memo & item bank", "Gemini writes findings memos in Russian or Kazakh and tags new test questions with the mistakes each option reveals."),
                ("Roles", "Methodologists see the whole region and manage schools; teachers upload and see only their own school."),
            ]),
            ("How it works", "<p>A FastAPI backend handles auth, schools, uploads, the item bank and Gemini calls. The analytics engine runs in the browser. Locally it runs on SQLite; on Vercel it uses Neon Postgres, since serverless functions don't keep files. Uploads accept CSV, .xlsx and .csv.gz in three formats, from a teacher's simple sheet to a full regional dataset.</p>"),
        ],
        "stack": ["PYTHON", "FASTAPI", "JAVASCRIPT", "POSTGRES", "GEMINI 2.5", "RU / KZ", "VERCEL"],
        "notes": ["The demo data is synthetic: 82 generated schools with planted patterns, and the app finds all of them.", "Root causes and hour effects are correlations; they should be confirmed with a pilot in a few schools."],
    },
    {
        "slug": "jarvis", "title": "Jarvis", "accent": "An AI that runs my day",
        "lead": "My personal assistant on Telegram. It runs 24/7 on my PC, plans my morning, makes short videos on its own and posts them when I tap a button.",
        "meta": [("BUILT", "With AI (Claude Code), directed by me"), ("STACK", "Python · Claude Code"), ("YEAR", "2026"), ("WHERE", "Telegram")],
        "chat": True,
        "sections": [
            ("Why", "<p>I kept doing the same small things every day: checking prayer times and weather, thinking of video ideas, rendering, uploading. So I built something that does them for me and asks only when a decision is actually mine.</p>"),
            ("What it does", [
                ("Morning briefing", "At 08:00: prayer times for the city I'm in (from the official Muftiyat API, using my live location), weather, and what I missed overnight."),
                ("Video autopilot", "At 10:00 it pitches two short-video ideas. One tap and it writes, renders and voices the video, then sends it back to me."),
                ("One-tap posting", "Buttons under each finished video post it to Instagram through the Graph API, to YouTube, or both."),
                ("Always on", "Runs as a scheduled task with a heartbeat to healthchecks.io, so I get told if it goes offline."),
            ]),
            ("How it works", """<p>A Python bridge long-polls the Telegram Bot API and hands each message to Claude Code with the right tools and context. Long jobs (rendering a video takes 30–60 minutes) run on a separate worker so chat stays responsive. Videos are rendered in a headless browser with three.js, voiced with neural TTS, and mixed with ffmpeg.</p>
<div class="code"><span class="c"># the loop, simplified</span>
<span class="k">while</span> <span class="t">True</span>:
    <span class="k">for</span> update <span class="k">in</span> telegram.get_updates(offset):
        job = route(update)            <span class="c"># chat, command, button, voice</span>
        (video_worker <span class="k">if</span> job.long <span class="k">else</span> main_worker).put(job)
    clock.tick()                       <span class="c"># 08:00 briefing, 10:00 ideas, heartbeat</span></div>"""),
        ],
        "stack": ["PYTHON", "TELEGRAM BOT API", "CLAUDE CODE", "INSTAGRAM GRAPH API", "THREE.JS", "FFMPEG", "TTS"],
        "notes": ["Private by design: it only answers me, and guests get a limited mode.", "Next: an offline alert to my phone and a web dashboard."],
    },
]


def page(i, c):
    nxt = CASES[(i + 1) % len(CASES)]
    meta = "".join(
        f'<a href="{m[2]}" target="_blank" rel="noopener" aria-label="{html.escape(m[1])} (opens in a new tab)"><div>{m[0]}<b>{html.escape(m[1])} ↗</b></div></a>' if len(m) > 2 else f"<div>{m[0]}<b>{html.escape(m[1])}</b></div>"
        for m in c["meta"])
    if c.get("chat"):
        visual = """<div class="shotwrap rv" style="display:flex;justify-content:center"><div><div class="chat">
  <div class="m">☀️ Good morning, Ansar. Fajr was at 06:12, Dhuhr is at 12:47.<br>−8°, light snow, wear the warm jacket.<br>2 messages came in overnight.<small>08:00</small></div>
  <div class="m">🎬 Two ideas for today:<br>1. Why you forget why you walked into a room<br>2. The reward of patience<div class="btns"><span>Make #1</span><span>Make #2</span></div><small>10:00</small></div>
  <div class="m me">make 1<small>10:02</small></div>
  <div class="m">✅ Video ready (67 s).<div class="btns"><span>📸 Instagram</span><span>▶️ YouTube</span><span>✅ Both</span></div><small>10:48</small></div>
</div><div class="chatcap">ILLUSTRATION · TIMES AND TEXT ARE EXAMPLES</div></div></div>"""
    else:
        visual = f'<div class="shotwrap rv"><div class="browser"><div class="bar"><i></i><i></i><i></i><span>{c["shot"][1]}</span></div><img src="{c["shot"][0]}" alt="{html.escape(c["title"])} screenshot"></div></div>'
    secs = ""
    for title, body in c["sections"]:
        if isinstance(body, list):
            body = '<div class="feats">' + "".join(f'<div class="feat rv"><div class="n">{k + 1:02d}</div><h4>{html.escape(h)}</h4><p>{html.escape(t)}</p></div>' for k, (h, t) in enumerate(body)) + "</div>"
        secs += f'<section class="sec"><h2 class="os rv">{title}</h2><div class="body rv">{body}</div></section>\n'
    stack = "".join(f"<span>{s}</span>" for s in c["stack"])
    notes = "".join(f"<li>{html.escape(n)}</li>" for n in c["notes"])
    return f"""<!doctype html>
<html lang="en">
<head>
<meta charset="utf-8">
<meta name="viewport" content="width=device-width, initial-scale=1">
<title>{c["title"]} — Ansar Gabit</title>
<meta name="description" content="{html.escape(c["lead"])}">
<meta name="theme-color" content="#07080a">
<link rel="icon" href="{ICON}">
{FONTS}
<link rel="stylesheet" href="../assets/case.css">
</head>
<body>
<a class="skip-link" href="#main">Skip to content</a>
<nav class="cnav" aria-label="Case study"><a class="back" href="../index.html#garage" data-go>← <b>ANSAR<i>.</i>GO</b></a><span class="idx">CASE {i + 1:02d} / {len(CASES):02d}</span></nav>
<main class="case" id="main">
  <header class="c-hero">
    <div class="kick">Case study {i + 1:02d}</div>
    <h1 class="os">{c["title"]}<em>.</em></h1>
    <p class="lead">{html.escape(c["lead"])}</p>
    <div class="meta">{meta}</div>
  </header>
  {visual}
  {secs}
  <section class="sec"><h2 class="os rv">Stack</h2><div class="body rv"><div class="stack">{stack}</div></div></section>
  <section class="sec"><h2 class="os rv">Honest notes</h2><div class="body rv"><ul class="notes">{notes}</ul></div></section>
  <a class="next" href="{nxt["slug"]}.html" data-go><div class="kick">Next case</div><h3 class="os">{nxt["title"]} →</h3></a>
</main>
<footer><span>© 2026 ANSAR GABIT</span><a href="../index.html" data-go>BACK TO THE SEASON ↑</a></footer>
<script>
// reveal on scroll + gentle tilt on the screenshot
const io = new IntersectionObserver((es) => es.forEach((e) => {{ if (e.isIntersecting) {{ e.target.classList.add("in"); io.unobserve(e.target); }} }}), {{ threshold: 0.12 }});
document.querySelectorAll(".rv").forEach((el) => io.observe(el));
const br = document.querySelector(".browser");
if (br && !matchMedia("(prefers-reduced-motion:reduce)").matches) addEventListener("scroll", () => {{
  const r = br.getBoundingClientRect(), k = Math.max(0, Math.min(1, 1 - r.top / innerHeight));
  br.style.transform = `rotateX(${{(1 - k) * 18}}deg) scale(${{0.9 + k * 0.1}})`;
}}, {{ passive: true }});
dispatchEvent(new Event("scroll"));
</script>
<script src="../assets/js/fx.js"></script>
</body>
</html>
"""


for i, c in enumerate(CASES):
    open(os.path.join(HERE, c["slug"] + ".html"), "w", encoding="utf8").write(page(i, c))
    print("wrote", c["slug"] + ".html")
