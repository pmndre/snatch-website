# snatch-website

The website for [Snatch](https://github.com/pmndre/snatch), served at [snatch.pmnd.re](https://snatch.pmnd.re).

Cloudflare Workers serves the static files directly, with no build step. The menu bar preview simulates traffic in your browser and doesn’t change your Mac’s firewall settings.

“Copy Pine Info” copies a link to the setup guide, not local connection details.

## Local preview

```bash
python3 -m http.server 5320 --bind 127.0.0.1
```

## Deploy

```bash
npx wrangler deploy
```

## Files

| Path | Contents |
|---|---|
| `index.html` | Page markup and interactive menu bar preview |
| `site.css` | Layout, typography, and responsive breakpoints |
| `landscape-art.js`, `landscape.js` | Pixel art and animation for the lookout, lake, forest, clouds, and birds |
| `panel.css` | Interactive menu bar preview styles |
| `panel.js` | Menu bar controls, sample endpoints, blocklists, and simulated traffic |
| `assets/` | Albert Sans font (SIL OFL), icons, and motion module |
| `images/` | Fallback artwork, app icon, panel screenshot, and Open Graph image |
| `_headers` | Cloudflare cache and security headers |
| `wrangler.jsonc` | Cloudflare Workers Static Assets config for `snatch.pmnd.re` |
| `.assetsignore` | Excludes repo metadata and config files from static uploads |
