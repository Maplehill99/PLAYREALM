# playrealm.com

Next.js project hosted on Vercel. Merging to `main` updates the live site.

| Address | Source |
| --- | --- |
| `/` | `public/index.html`, `home.css`, `home.js` |
| `/games` (Classic Games) | `public/games.html` |
| `/games/bubble-realm`, `/games/vegas-run` | `app/games/` |
| `/play/tai-chi-flow/`, `/play/garden-harvest/`, `/play/rhythm-pong/` | `public/play/` |
| Hand-tracking library and model | `public/shared/vision/` |

`/` opens outside the castle; `/#games` opens in the courtyard. The games link back
to `/#games` and accept `?pose=seated` or `?pose=standing`.

Everything is free for now. The version with the $3.99 membership (Stripe links,
member page, one free Tai Chi Flow session) is commit `7d5ce71`.

Support email and company name are in `public/config.js`.

```bash
npm install
npm run dev     # http://localhost:3000
npm run build
```
