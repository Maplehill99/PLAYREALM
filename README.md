# playrealm.com

Next.js project hosted on Vercel. Merging to `main` updates the live site.

| Address | Source |
| --- | --- |
| `/` | `public/index.html` |
| `/games` (Classic Games) | `public/games.html` |
| `/games/bubble-realm`, `/games/vegas-run` | `app/games/` |
| `/play/garden-harvest/`, `/play/tai-chi-flow/` | `public/play/` |
| Hand-tracking library and model | `public/shared/vision/` |

Payment links, support email, company name and the draft switch are all in
`public/config.js`. Set `draft: false` before the site goes live.

```bash
npm install
npm run dev     # http://localhost:3000
npm run build
```
