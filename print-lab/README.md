# print-lab

The dither art on the landing page (`halo/`), drawn in the Print direction:
board prints, the feature illustrations, the 3D feature art and the "sent"
moment. A Vite + React + Tailwind sandbox with dithercn.

The site doesn't build this folder. Its output is committed under
`halo/public/print-lab/` and served from there:

```sh
cd print-lab
npm install
npx vite build --config vite.print.config.ts   # writes ../halo/public/print-lab
```

`npm run dev` opens the sandbox for working on the art.
