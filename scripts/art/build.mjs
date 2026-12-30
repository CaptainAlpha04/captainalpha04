// Draws everything in assets/. Run by hand after changing the art:  node scripts/art/build.mjs
// Each moving picture also gets a still copy, shown to people who ask their system for less motion.
import { mkdirSync, writeFileSync } from 'node:fs';
import { banner } from './banner.mjs';
import { golem, githide, rev, TALL, urdu, WIDE } from './cards.mjs';
import { C, seal, svg } from './kit.mjs';
import { tools } from './tools.mjs';

const out = new URL('../../assets/', import.meta.url);
mkdirSync(out, { recursive: true });
const save = (name, s) => { writeFileSync(new URL(name, out), s); console.log(name.padEnd(26), `${Math.round(s.length / 1024)} KB`); };
const both = (name, draw) => { save(`${name}.svg`, draw(null)); save(`${name}-still.svg`, draw(0.1)); };

both('banner', (still) => banner({ still }));
both('banner-narrow', (still) => banner({ narrow: true, still }));
both('golem', (still) => golem(WIDE, still));
both('golem-narrow', (still) => golem(TALL, still));
both('rev', (still) => rev(WIDE, still));
both('rev-narrow', (still) => rev(TALL, still));
both('urdu-llm', (still) => urdu(WIDE, still));
both('urdu-llm-narrow', (still) => urdu(TALL, still));
both('githide', (still) => githide(WIDE, still));
both('githide-narrow', (still) => githide(TALL, still));
save('tools.svg', tools());
save('tools-narrow.svg', tools({ narrow: true }));
save('mark.svg', svg(24, 24, '', `<rect width="24" height="24" fill="${C.seal}"/>${seal(0, 0, 24)}`, 2));
