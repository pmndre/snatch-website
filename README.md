# snatch-website

The website for [Snatch](https://github.com/pmndre/snatch), served at [snatch.pmnd.re](https://snatch.pmnd.re).

Plain static files, served with no build step on Cloudflare Workers Static Assets. Both interactive previews (the hero menu bar panel and the Ask Me alert) run locally in the browser with simulated traffic and don't touch your Mac's firewall.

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
| `index.html` | Page markup, hero panel preview, Ask Me alert demo, and setup steps |
| `site.css` | Layout, typography, responsive breakpoints, and Ask Me alert styles |
| `panel.css` | Interactive menu bar preview styles |
| `panel.js` | Simulated firewall modes, automatic Pine route decisions, DNS/VPN switches, and counters |
| `demo.js` | Interactive Ask Me alert scope, duration, and verdict simulation |
| `assets/` | Albert Sans font (SIL OFL), icons, motion, and scroll moment modules |
| `images/` | Hero artwork, app icon, wordmark, fallback screenshots, and Open Graph image |
| `_headers` | Cloudflare cache and security headers |
| `wrangler.jsonc` | Cloudflare Workers Static Assets config for `snatch.pmnd.re` |
| `.assetsignore` | Excludes repo metadata and config files from static uploads |
