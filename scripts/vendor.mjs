// Copies GSAP from node_modules into the static landing page, so the site loads no third-party scripts.
import { copyFileSync, mkdirSync } from "node:fs";
const out = "site/public/vendor";
mkdirSync(out, { recursive: true });
for (const f of ["gsap.min.js", "ScrollTrigger.min.js", "SplitText.min.js", "DrawSVGPlugin.min.js"]) {
  copyFileSync(`node_modules/gsap/dist/${f}`, `${out}/${f}`);
}
