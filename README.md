# ANSAR.GO — Developer Season 2026

My portfolio, built like a Formula 1 season: one year of learning to code, told as a race.

**Live:** https://ansar-portfolio-seven.vercel.app

![Portfolio preview](assets/og.jpg)

## What's inside

- **Lights-out intro** — the `ANSAR.GO` logo decodes from code glyphs, five red lights count the loading, then the logo flies into the nav.
- **Hero** — a portrait that glitch-swaps into ASCII, an x-ray lens under the cursor, a depth-mapped 3D tilt, and a name set in a variable font that widens near the cursor.
- **The season so far** — a three.js circuit where a procedural race car drives one lap per scroll, with month boards, a chase camera and a "lap complete" finish.
- **Journey** — a 3D tunnel of chapters, from my first commit in February to Go in October.
- **Pit wall** — a bento dashboard: my GitHub contribution calendar, the latest push (live from the GitHub API), Taraz local time, what I'm building now and a CV download.
- **From the terminal** — a working shell: try `help`, `projects`, `neofetch`, `sudo hire ansar`.
- **Garage** — projects split honestly into *hand-coded* and *built with AI*, in a sideways pit lane with view-transition case studies.
- **Extras** — telemetry HUD (scroll speed as km/h), day/night race mode, skid-mark cursor, sound (off by default), and a mini game behind the Konami code.

## Stack

Plain HTML, CSS and JavaScript — no framework, no build step.
[three.js](https://threejs.org) for the 3D scenes, [Lenis](https://lenis.darkroom.engineering) for smooth scrolling, deployed on Vercel.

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
