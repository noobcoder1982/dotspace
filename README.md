<div align="center">

# DOTSPACE

**A spatial, canvas-based New Tab browser extension for Firefox, Microsoft Edge, and Safari.**

Smooth zoom, Figma-style grid snapping, live YouTube Music & BitChord sync with word-by-word lyrics, and embedded YouTube playback — all stored locally in your browser.

[![Repo](https://img.shields.io/badge/GitHub-noobcoder1982%2Fdotspace-18181b?style=flat-square&logo=github)](https://github.com/noobcoder1982/dotspace)
[![Manifest V3](https://img.shields.io/badge/Manifest-V3-dc7a63?style=flat-square)](public/manifest.json)
[![React 19](https://img.shields.io/badge/React-19-61dafb?style=flat-square&logo=react&logoColor=white)](package.json)
[![TypeScript](https://img.shields.io/badge/TypeScript-5.7-3178c6?style=flat-square&logo=typescript&logoColor=white)](package.json)

<br />

<img src="docs/screenshots/hero-lyrics.jpg" alt="DOTSPACE spatial canvas with live word-by-word lyrics" width="100%" />

</div>

---

## Features

- **Infinite Spatial Canvas**
  - Smooth `Ctrl + Scroll` cursor-anchored zoom, `Space` / middle-click / `Hand` panning, and `Shift + Scroll` horizontal pan.
  - **Assisted** & **Auto Grid** layout modes with Figma-style edge/height snapping, alignment guides, and a one-click **Fix layout** button.
  - Multiple workspaces (`Home`, `Personal`, `Business`, `Study`) with local IndexedDB persistence and JSON export.
- **Now Playing (Music Widget)**
  - Live sync with **YouTube Music** and **BitChord** tabs (play/pause, next/prev, drag-to-seek).
  - **Classic** (square cover + adaptive ambient glow) and **Vinyl Turntable** (spinning grooved disc + animated tonearm) styles.
  - Apple Music–style progressive blur & top/bottom fade with **word-by-word gradient wipe lyrics** (`lrclib.net`) and customizable lyrics size.
- **YouTube Video Widget**
  - Paste any YouTube URL or automatically carry over playback from a background `youtube.com/watch` tab, complete with an **Up next** drawer.
- **Customizable Appearance**
  - **Dark & Light modes**, 6 accent colors, custom wallpaper with adjustable blur, selectable **Dots / Gridlines** patterns with thickness/size sliders, and **Windows / Geist / Inter / Mono** font presets.
- **Predictive Google Search**
  - Top-bar Google search with live autocomplete suggestions and direct URL navigation.

---

## Gallery

<table>
  <tr>
    <td width="50%">
      <img src="docs/screenshots/dark-workspace.jpg" alt="Dark mode workspace" />
      <p align="center"><sub><b>Dark Mode Workspace</b> — Violet accent & gridlines</sub></p>
    </td>
    <td width="50%">
      <img src="docs/screenshots/light-mode.jpg" alt="Light mode workspace" />
      <p align="center"><sub><b>Light Mode Workspace</b> — Crisp surfaces with dark Music card</sub></p>
    </td>
  </tr>
  <tr>
    <td width="50%">
      <img src="docs/screenshots/widget-library.jpg" alt="Widget library" />
      <p align="center"><sub><b>Widget Library</b> — Live scaled previews & glowing NEW badges</sub></p>
    </td>
    <td width="50%">
      <img src="docs/screenshots/settings-appearance.jpg" alt="Appearance settings" />
      <p align="center"><sub><b>Appearance Settings</b> — Themes, accents, fonts, wallpaper & grid controls</sub></p>
    </td>
  </tr>
</table>

---

## Installation

### Firefox
1. Download the latest `.xpi` file from [Releases](https://github.com/noobcoder1982/dotspace/releases) (or build locally).
2. For unsigned `.xpi` builds in **Firefox Developer Edition / Nightly / ESR**, set `xpinstall.signatures.required` to `false` in `about:config`, then drag and drop the `.xpi` into Firefox.
3. For temporary testing in standard Firefox, open `about:debugging#/runtime/this-firefox` → **Load Temporary Add-on…** → select `dist/manifest.json`.

### Microsoft Edge / Chrome
1. Open `edge://extensions` (or `chrome://extensions`) and enable **Developer mode**.
2. Drag and drop the Edge `.zip` package onto the page, or click **Load unpacked** and select `dist-edge/`.

### Safari (macOS)
1. Unzip `dotspace-safari-*.zip` on your Mac.
2. Convert it into an Xcode project:
   ```bash
   xcrun safari-web-extension-converter ~/Downloads/dotspace-safari --app-name DOTSPACE --macos-only
   ```
3. Build and run (`⌘R`) in Xcode, then enable **Develop → Allow Unsigned Extensions** and turn on **DOTSPACE** in **Safari → Settings → Extensions**.

---

## Local Development

```bash
git clone https://github.com/noobcoder1982/dotspace.git
cd dotspace
npm install
npm run dev
```

Build the production extension bundle into `dist/`:

```bash
npm run build
```

---

<div align="center">
  <sub>Built with React 19, Vite, Tailwind CSS v4, and Zustand.</sub>
</div>
