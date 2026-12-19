# Art sources

The woodblock prints are drawn in code with anidoodle (Apache-2.0). `hero.ts` is the README print, `sync.ts` the laptop-and-phone print. Render: put the file in an anidoodle engine project under `src/canvas-core/`, add `src/hosts/page-<name>.ts` that calls `mountFilm`, then `node tools/still.mjs <name> --out out/<name>.png --scale 2`.
