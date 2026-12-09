# ANSAR.GO — street edition

My portfolio as a street-art wall: a 3D spray can you scrub with the scrollbar, neon spray, torn paper and a gallery corridor you walk through.

**Live:** https://ansar-portfolio-seven.vercel.app

![Portfolio preview](assets/og.jpg)

## What's inside

- **Scroll-scrubbed 3D hero** — a spray can tagged `ANSAR.GO`, modelled and rendered in Blender (120 frames). Scrolling plays it like video: it spins, pops its cap, comes apart into an exploded view and sprays neon paint. Blender also exported every part's screen position per frame, so the labels (Go APIs, TypeScript, React, Postgres, Docker) track the parts exactly.
- **Statement** — big staggered type with neon wet-paint words.
- **Stack tabs** — Go / TypeScript / React / Postgres / AI tools, each with real projects and dates.
- **Gallery of works** — a CSS 3D corridor you walk through by scrolling, projects hung on the walls (hand-coded and built-with-AI labelled honestly).
- **Contact** — a neon form that opens your mail app, plus Telegram and GitHub.
- **Hold the mouse anywhere to spray paint.**

## Stack

Plain HTML, CSS and JavaScript — no framework, no build step.
Blender for the hero render, CSS 3D for the corridor, [Lenis](https://lenis.darkroom.engineering) for smooth scrolling, deployed on Vercel.

Performance matters as much as the effects: everything redraws only when it changes, off-screen animation pauses, and slower devices drop into a lite mode automatically.

## Run locally

The 3D scenes and image effects need to be served over HTTP (not opened as a file):

```bash
python -m http.server 8765
# open http://localhost:8765
```

Case-study pages are generated from `case/build.py`:

```bash
python case/build.py
```

## Contact

- GitHub: [ansargabit-ctrl](https://github.com/ansargabit-ctrl)
- Telegram: [@sumrakcode](https://t.me/sumrakcode)
- Instagram: [@sumrakdev](https://instagram.com/sumrakdev)
