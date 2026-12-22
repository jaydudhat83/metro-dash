# Metro Dash

A vibrant 3D endless subway runner built to run smoothly across **Android, iOS, PC, tablet, and Smart TV** browsers.

**Live Demo:** https://metro-dash-837805407464.asia-southeast1.run.app

## Features
- **3D Endless Runner**: Articulated runner, static trains, ramp-boarding trains for rooftop runs, oncoming moving Express trains (with horn warnings and headlight beams), jump barriers, overhead roll barriers, forgiving side-scrape stumbles, and chasing Inspector + hound.
- **Power-Ups & Progression**: Coin Magnet, Jetpack sky coin highway, Super Sneakers, 2x Score Multiplier, Mystery Boxes, Revive Keys, Headstarts, Score Boosters, Daily Rewards, and 3-mission sets that raise your permanent multiplier up to `x30`.
- **Unlockables**:
  - 6 runners (*Kai, Maya, Bolt, Nori, Nova, Rex*)
  - 5 hoverboards with unique perks (*Classic Glide, Sky Bouncer, Wave Rider, Gold Streak, Cloud Drift*)
  - Power-up duration upgrades (Levels 1–6)
  - 4 city worlds (*Sunny Central, Sunset Harbor, Blossom Park, Starlight Express*)
- **Universal Controls**:
  - **Mobile (Android & iOS)**: Swipe to steer/jump/roll, double-tap or tap corner button for hoverboard, safe-area insets, installable PWA.
  - **PC & Mac**: Arrow keys / `WASD`, `Space` (jump / double-tap hoverboard), `H` / `E` / `Shift` (hoverboard), `P` / `Esc` (pause), `M` (mute).
  - **Smart TV Remote**: Auto-detected 10-foot UI mode, D-Pad spatial menu navigation with gold focus rings, `OK/Enter` hoverboard & confirm, Samsung Tizen / LG webOS Back support.
  - **Gamepad API**: D-Pad / left stick movement, `A` jump, `B`/`X`/`Y` hoverboard, `Start` pause.
- **Zero-Dependency Audio & Server**: Synthesized Web Audio SFX + adaptive arcade beat, automatic FPS quality scaling, WebGL 2D Canvas fallback, and a zero-dependency Node.js static server with gzip compression and ETags.

## Local Development

```bash
bun install      # or npm install
bun run dev      # starts Vite dev server on http://127.0.0.1:5173
```

## Production Build & Run

```bash
bun run build    # bundles into dist/
npm start        # runs Node.js server on $PORT (default 8080)
```
