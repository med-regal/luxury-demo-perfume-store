# NOIR & AMBRE — luxury perfume store demo (lazy 3D bottle, filters, cart, mock checkout)

Vite + vanilla JS. 3D / heavy code is code-split and loaded only when visible.

## Run
```
npm install
npm run dev      # local dev
npm run build    # outputs ./dist
```

## Deploy on Netlify
- **Git:** import this repo — `netlify.toml` already sets build `npm run build`, publish `dist`.
- **CLI:** `npm i -g netlify-cli && netlify deploy --build --prod`
- **Drag & drop:** run `npm run build`, then drop the `dist` folder at app.netlify.com/drop.
