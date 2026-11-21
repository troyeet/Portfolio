# Jeth Roy Delos Santos · Portfolio

A static portfolio with Roblox environment and model galleries and an interactive WebGL2 viewer for The Grand Arena. The site runs directly on Apache or any static HTTP server.

## Local preview

Open the project through XAMPP at `http://localhost/Jethroy/Portfolio/`, or run `serve.bat` to start a server on port 8000. With Python, you can also run `python -m http.server 8000` from the project root.

Open `preview-offline.html` for a standalone copy with the images, fonts, résumé, and model embedded. Rebuild it after editing the site with `python tools/build-preview.py`.

## Project structure

```text
index.html             Page content and navigation
assets/
  css/site.css         Typography, page layout, and theme transition
  css/arena.css        3D lab, cameras, and drawing views
  css/work.css         Categorized work contact sheet and shared preview
  css/gallery.css      Full-size render viewer
  css/profile.css      Apps, About, and Contact layouts
  css/motion.css       Staged hero, section, and image reveals
  js/theme.js          Prepaint theme selection, persistence, and spark portal
  js/site.js           Section navigation and copy-email control
  js/arena.js          GLB loading, WebGL2 rendering, cameras, and lab controls
  js/gallery.js        Image viewer, thumbnails, touch paging, and focus restoration
  js/work-browser.js   Project selection and preview transitions
  js/motion.js         One-time reveals as content scrolls into view
  js/sound.js          Optional UI sounds and the theme portal cue
  data/projects.json   Roblox projects and render captions
  images/work/         Optimized WebP work renders
  images/builds/       Original environment renders
  images/models/       Original model renders
  fonts/               Local Space Grotesk, DM Sans, and Instrument Serif
  models/              GLB geometry for the Arena preview, 3D view, and drawings
  documents/           Public résumé PDF
img/                   Source photos used by the site and résumé tooling
tools/                 Gallery, offline preview, and PDF build scripts
```

Deploy `index.html` with the assets it references. The portfolio uses WebP versions of the original work renders. The hero portrait comes from `img/troyeet-color-nobg.png`, and the tab icon comes from `img/troyeet-bw-nobg.png`. The Grand Arena cover is rendered from the same model used in the lab.

## Adding Roblox work

Put your render in `assets/images/builds/` or `assets/images/models/`. Add an entry to `environments` or `models` in [the project catalog](assets/data/projects.json). Paths in the catalog are relative to `assets/images/`.

```json
{
  "title": "Harbor District",
  "category": "City builds",
  "type": "Roblox environment",
  "renders": [
    { "file": "builds/harbor-day.webp", "caption": "Harbor by day" },
    { "file": "builds/harbor-night.webp", "caption": "Harbor at night" }
  ]
}
```

Projects with the same `category` appear together. A new category, such as `Weapons`, appears when it has its first project. The first render is the cover. Append additional views to the project’s `renders` list. Run `python tools/build-preview.py` to regenerate the gallery and the offline preview, or `python tools/build_projects.py` to update only the gallery in `index.html`.

## Editing the rest of the portfolio

- Update the introduction, development projects, background, contact details, and section links in `index.html`.
- Change colors and typography in the theme variables at the top of `assets/css/site.css`. If the page background changes, also update the theme-color values in `assets/js/theme.js` and `index.html`.
- To replace the arena, update its `data-model` paths and cover images, then review the camera presets and model statistics. The Work preview, 3D view, and Drawings share one parsed copy of the model when their paths match.
- The public résumé is linked from the hero and About. Update the PDF under `assets/documents/` or rebuild it with `python tools/build-resume.py` using ReportLab. The PDF generator uses the existing résumé photo under `img/`.

## 3D lab controls

Use the exterior camera buttons or press `1`–`3` while the 3D canvas has focus. Drag or use the arrow keys to orbit. Use the zoom controls, pinch, or press `+`/`-` to zoom. The Drawings tab offers an orbitable perspective and fixed cutaway plan, front, and side views. A static cover is available when WebGL2 is unavailable.
