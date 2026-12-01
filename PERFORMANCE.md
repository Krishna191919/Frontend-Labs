# PERFORMANCE.md — Assignment 1.6: Web Performance

Branch: `assignment-1.6` · Method: `npm run build && npx vite preview` → Lighthouse
(mobile, default throttling, Edge headless via `CHROME_PATH`), **3 runs, median kept**.
Reports: [`lighthouse/before.report.html`](lighthouse/before.report.html) ·
[`lighthouse/after.report.html`](lighthouse/after.report.html) (+ matching `.json`).

## Before / After (median of 3 runs)

| Metric | Before | After | Δ |
| --- | --- | --- | --- |
| **Performance score** | **78** | **92** | **+14** ✅ (target ≥ 90) |
| Accessibility | 100 | 100 | — |
| Best Practices | 100 | 100 | — |
| SEO | 83 | 83 | — |
| FCP | 1.60 s (1597 ms) | 1.79 s (1787 ms) | +190 ms ⚠ (run noise ±200 ms; see notes) |
| LCP | 4.43 s (4430 ms) | **3.25 s (3248 ms)** | **−1.18 s** |
| TBT | 94 ms | **0 ms** | **−94 ms** |
| CLS | 0.141 | **0** | **−0.141** |
| Speed Index | — | 2.2 s | — |
| JS transferred | 97.0 kB | 97.1 kB | +0.1 kB (unchanged, as expected) |
| Image transferred | 128.8 kB | **86.8 kB** | **−42.0 kB** |
| Total transferred | 290.7 kB | **249.8 kB** | **−40.9 kB** |

## Change log

| # | Change | Why | Measured effect |
| --- | --- | --- | --- |
| 1 | Hero image: `w=2000&q=90` bare `<img>` → `srcSet` 480/800/1200w + `fm=webp&q=75`, explicit `width/height`, `fetchPriority="high"` | Right size + modern format for the viewport; dimensions reserve space | Image bytes 128.8 → 86.8 kB (−42 kB); hero no longer causes CLS |
| 2 | Added below-the-fold image with `loading="lazy" decoding="async"` + dimensions | Offscreen images must not compete with LCP; dims prevent shift | Zero impact on initial load; contributes to CLS 0 |
| 3 | Users loading state gets `min-h-64` | Reserve the grid's height so list arrival causes no shift | CLS 0.141 → **0** |
| 4 | `<link rel="preload" as="image" imagesrcset … fetchpriority="high">` for the LCP hero | The `<img>` only exists after React renders — preload starts the download in parallel with JS | LCP 4.4 s → 3.2 s (biggest single win) |
| 5 | Fonts: `preconnect` (×2) + `display=swap` (already present from 1.3) | Avoid extra DNS/TLS round-trips; text renders during font fetch | No FCP regression from fonts |
| 6 | Route/vendor code splitting (kept from 1.5) | First paint ships only shell + vendor | TBT ~0 ms; JS unchanged at ~97 kB |
| 7 | Cache headers: `preview.headers` + `serve.js` (below) | Simulate production caching | Verified with `curl -I` |

## Caching headers

Verified locally (`node serve.js` → `http://localhost:4000`):

```
$ curl -I http://localhost:4000/
HTTP/1.1 200 OK
Cache-Control: no-cache

$ curl -I http://localhost:4000/assets/Card-IF00A6Bj.js
HTTP/1.1 200 OK
Cache-Control: public, max-age=31536000, immutable

$ curl -I http://localhost:4173/          # vite preview (vite.config.js preview.headers)
HTTP/1.1 200 OK
Cache-Control: no-cache
```

### Deployment header table (Nginx / CDN — notes only)

| Resource | Header | Why |
| --- | --- | --- |
| `index.html` (SPA entry) | `Cache-Control: no-cache` | Must revalidate every time so it points at the newest content hashes |
| `/assets/*-<hash>.js\|css\|woff2` | `Cache-Control: public, max-age=31536000, immutable` | Content change ⇒ filename changes; safe to never revalidate |
| Images (self-hosted, hashed names) | `public, max-age=31536000, immutable` | Same hash logic as assets |
| Images (CDN URLs, e.g. Unsplash) | whatever the CDN sends | Not ours to control; params in URL act as the cache key |
| API JSON | `no-store` (auth) or short `max-age` + `ETag` | Freshness/privacy; `ETag` lets 304s skip the body |

**CDN purge on deploy:** hashed assets never need purging (new hash = new URL). On deploy,
purge/invalidate **only `index.html`** (or everything — cheap either way) so the edge stops
serving the old entry that references dead hashes. Compare with **4.5 service workers**:
HTTP cache is controlled by the server's headers and dies with the tab/session policy,
while a SW adds an app-controlled runtime cache (stale-while-revalidate, offline shell)
*sits in front of* the HTTP cache — complementary layers, not replacements.

## Remaining Lighthouse opportunities (chosen not to fix)

| Opportunity | Saving | Why kept |
| --- | --- | --- |
| Unused JavaScript | ~31 kB | Parts of `react-router`/`react-query` not exercised on the Home route. Splitting vendor further creates more requests and hurts the cache story from 1.5 — accepted |
| FCP +190 ms vs baseline | — | Within Lighthouse run-to-run noise (earlier runs: 1583–1787 ms for identical builds). Render-blocking Google Fonts CSS + ~15 kB Tailwind CSS are deliberate trade-offs for correct styling |
| LCP still 3.2 s (> 2.5 s "good") | — | Lab uses simulated mobile throttling + a **remote** Unsplash CDN. Self-hosting the WebP in `/public` would fix it, but the guide's own examples use Unsplash URLs; noted as the top follow-up |

## How to reproduce

```bash
npm run build && npx vite preview     # audit this, never the dev server
node serve.js                          # header-accurate server on :4000
npx lighthouse http://localhost:4173/ --output=html --output=json \
  --output-path=./lighthouse/run --chrome-flags="--headless=new"
```
