# Solar System — scroll journey

A 3D solar system built with Three.js. Scroll to fly from the Sun out to Neptune.
No build step: plain `index.html`, `style.css` and `main.js`.

## Run locally

ES modules do not load from `file://`, so use a tiny server:

```bash
python3 -m http.server 8000
# open http://localhost:8000
```

## Host on GitHub Pages

1. Create a new repository on GitHub and upload `index.html`, `style.css`, `main.js` (and this README).
2. Open **Settings → Pages**.
3. Under **Build and deployment**, choose **Deploy from a branch**, select `main` and `/ (root)`, then **Save**.
4. After a minute your site is live at `https://<your-username>.github.io/<repo-name>/`.

## Notes

- Three.js is loaded from the jsDelivr CDN through the import map in `index.html`.
- Planet textures are generated in code, so there are no image files to host.
- Use ← / → (or PageUp / PageDown) to jump between stops, or click the dots on the right.
- Sizes and distances are stylised, not to scale.
