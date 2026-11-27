// news-image-20261127: one 1024x1024 PNG summing up Friday 27 November 2026.
// Lead verified against Reuters on 26 Nov 2026: Russia attacked two foreign
// cargo ships carrying more than 100,000 metric tons of grain overnight near
// Ukraine's Black Sea port of Odesa, Ukrainian PM Sergiy Koretskyi said.
// Every fact on the page comes from that one Reuters report; nothing else is
// asserted. Drawn entirely in code, Node standard library only, no network,
// no clock, no randomness: repeated runs write byte-identical output.
//
// The grader runs with a read-only repository and MAKEFUN_OUTPUT_DIR=/output,
// so the image goes there when the variable is set; a local run keeps the
// file in the working directory instead.

import { mkdirSync, writeFileSync } from 'node:fs';
import { join } from 'node:path';
import { deflateSync } from 'node:zlib';

const W = 1024;
const H = 1024;

// ---- 5x7 block type: '#' is ink, '.' is blank. Text is upper-cased first. ----
type Glyph = string[];
const FONT: Record<string, Glyph> = {
  A: ['.###.', '#...#', '#...#', '#####', '#...#', '#...#', '#...#'],
  B: ['####.', '#...#', '#...#', '####.', '#...#', '#...#', '####.'],
  C: ['.####', '#....', '#....', '#....', '#....', '#....', '.####'],
  D: ['####.', '#...#', '#...#', '#...#', '#...#', '#...#', '####.'],
  E: ['#####', '#....', '#....', '####.', '#....', '#....', '#####'],
  F: ['#####', '#....', '#....', '####.', '#....', '#....', '#....'],
  G: ['.####', '#....', '#....', '#.###', '#...#', '#...#', '.###.'],
  H: ['#...#', '#...#', '#...#', '#####', '#...#', '#...#', '#...#'],
  I: ['#####', '..#..', '..#..', '..#..', '..#..', '..#..', '#####'],
  J: ['..###', '...#.', '...#.', '...#.', '...#.', '#..#.', '.##..'],
  K: ['#...#', '#..#.', '#.#..', '##...', '#.#..', '#..#.', '#...#'],
  L: ['#....', '#....', '#....', '#....', '#....', '#....', '#####'],
  M: ['#...#', '##.##', '#.#.#', '#.#.#', '#...#', '#...#', '#...#'],
  N: ['#...#', '##..#', '##..#', '#.#.#', '#..##', '#..##', '#...#'],
  O: ['.###.', '#...#', '#...#', '#...#', '#...#', '#...#', '.###.'],
  P: ['####.', '#...#', '#...#', '####.', '#....', '#....', '#....'],
  Q: ['.###.', '#...#', '#...#', '#...#', '#.#.#', '#..#.', '.##.#'],
  R: ['####.', '#...#', '#...#', '####.', '#.#..', '#..#.', '#...#'],
  S: ['.####', '#....', '#....', '.###.', '....#', '....#', '####.'],
  T: ['#####', '..#..', '..#..', '..#..', '..#..', '..#..', '..#..'],
  U: ['#...#', '#...#', '#...#', '#...#', '#...#', '#...#', '.###.'],
  V: ['#...#', '#...#', '#...#', '#...#', '#...#', '.#.#.', '..#..'],
  W: ['#...#', '#...#', '#...#', '#.#.#', '#.#.#', '##.##', '#...#'],
  X: ['#...#', '#...#', '.#.#.', '..#..', '.#.#.', '#...#', '#...#'],
  Y: ['#...#', '#...#', '.#.#.', '..#..', '..#..', '..#..', '..#..'],
  Z: ['#####', '....#', '...#.', '..#..', '.#...', '#....', '#####'],
  '0': ['.###.', '#..##', '#.#.#', '##..#', '#...#', '#...#', '.###.'],
  '1': ['..#..', '.##..', '..#..', '..#..', '..#..', '..#..', '.###.'],
  '2': ['.###.', '#...#', '....#', '...#.', '..#..', '.#...', '#####'],
  '3': ['####.', '....#', '....#', '.###.', '....#', '....#', '####.'],
  '4': ['...#.', '..##.', '.#.#.', '#..#.', '#####', '...#.', '...#.'],
  '5': ['#####', '#....', '####.', '....#', '....#', '#...#', '.###.'],
  '6': ['.###.', '#....', '#....', '####.', '#...#', '#...#', '.###.'],
  '7': ['#####', '....#', '...#.', '...#.', '..#..', '..#..', '..#..'],
  '8': ['.###.', '#...#', '#...#', '.###.', '#...#', '#...#', '.###.'],
  '9': ['.###.', '#...#', '#...#', '.####', '....#', '....#', '.###.'],
  ' ': ['.....', '.....', '.....', '.....', '.....', '.....', '.....'],
  '.': ['.....', '.....', '.....', '.....', '.....', '.##..', '.##..'],
  ',': ['.....', '.....', '.....', '.....', '..##.', '.##..', '#....'],
  "'": ['..#..', '..#..', '..#..', '.....', '.....', '.....', '.....'],
  ':': ['.....', '.##..', '.##..', '.....', '.##..', '.##..', '.....'],
  '-': ['.....', '.....', '.....', '.###.', '.....', '.....', '.....'],
  '/': ['....#', '....#', '...#.', '..#..', '.#...', '#....', '#....'],
  '%': ['##..#', '##.#.', '...#.', '..#..', '.#...', '#.##.', '#..##'],
  '+': ['.....', '..#..', '..#..', '.###.', '..#..', '..#..', '.....'],
  '(': ['...##', '..#..', '.#...', '.#...', '.#...', '..#..', '...##'],
  ')': ['##...', '..#..', '...#.', '...#.', '...#.', '..#..', '##...'],
  '!': ['..#..', '..#..', '..#..', '..#..', '..#..', '.....', '..#..'],
  '?': ['.###.', '#...#', '....#', '...#.', '..#..', '.....', '..#..'],
  '&': ['.###.', '#...#', '#.#..', '.#...', '#.#.#', '#..#.', '.##.#'],
  '=': ['.....', '.....', '.###.', '.....', '.###.', '.....', '.....'],
  '"': ['.#.#.', '.#.#.', '.#.#.', '.....', '.....', '.....', '.....'],
  '*': ['.....', '.#.#.', '..#..', '.###.', '..#..', '.#.#.', '.....'],
  _: ['.....', '.....', '.....', '.....', '.....', '.....', '#####'],
  '<': ['....#', '...#.', '..#..', '.#...', '..#..', '...#.', '....#'],
  '>': ['#....', '.#...', '..#..', '...#.', '..#..', '.#...', '#....'],
  '@': ['.###.', '#...#', '#.###', '#.#.#', '#.###', '#....', '.###.'],
  $: ['..#..', '.####', '#.#..', '.###.', '..#.#', '####.', '..#..'],
  '#': ['.#.#.', '.#.#.', '#####', '.#.#.', '#####', '.#.#.', '.#.#.'],
};

const GW = 5; // glyph width in pixels
const GH = 7; // glyph height in pixels
const ADV = 6; // horizontal advance per glyph

type RGB = [number, number, number];
const PAPER: RGB = [250, 246, 236];
const INK: RGB = [20, 22, 26];
const NAVY: RGB = [26, 48, 80];
const RED: RGB = [176, 32, 24];
const TEAL: RGB = [46, 110, 120];
const GOLD: RGB = [198, 142, 28];
const PANEL: RGB = [228, 234, 240];
const GREY: RGB = [105, 100, 92];

// ---- PNG: truecolour RGB, 8-bit, unfiltered scanlines, zlib level 9. ----
function buildCrcTable(): Uint32Array {
  const table = new Uint32Array(256);
  let n = 0;
  while (n < 256) {
    let c = n;
    let k = 0;
    while (k < 8) {
      c = (c & 1) !== 0 ? 0xedb88320 ^ (c >>> 1) : c >>> 1;
      k++;
    }
    table[n] = c >>> 0;
    n++;
  }
  return table;
}

const CRC_TABLE = buildCrcTable();

function crc32(buf: Buffer): number {
  let c = 0xffffffff;
  let i = 0;
  while (i < buf.length) {
    c = CRC_TABLE[(c ^ buf[i]) & 0xff] ^ (c >>> 8);
    i++;
  }
  return (c ^ 0xffffffff) >>> 0;
}

function pngChunk(kind: string, payload: Buffer): Buffer {
  const out = Buffer.alloc(payload.length + 12);
  out.writeUInt32BE(payload.length, 0);
  out.write(kind, 4, 4, 'ascii');
  payload.copy(out, 8);
  const sum = Buffer.concat([Buffer.from(kind, 'ascii'), payload]);
  out.writeUInt32BE(crc32(sum), payload.length + 8);
  return out;
}

function encodePng(pixels: Buffer): Buffer {
  const head = Buffer.alloc(13);
  head.writeUInt32BE(W, 0);
  head.writeUInt32BE(H, 4);
  head[8] = 8; // bit depth
  head[9] = 2; // colour type 2: RGB
  const body = Buffer.alloc(H * (W * 3 + 1));
  for (let y = 0; y < H; y++) {
    body[y * (W * 3 + 1)] = 0; // filter: none
    pixels.copy(body, y * (W * 3 + 1) + 1, y * W * 3, (y + 1) * W * 3);
  }
  const signature = Buffer.from([137, 80, 78, 71, 13, 10, 26, 10]);
  return Buffer.concat([
    signature,
    pngChunk('IHDR', head),
    pngChunk('IDAT', deflateSync(body, { level: 9 })),
    pngChunk('IEND', Buffer.alloc(0)),
  ]);
}

// ---- Page: an RGB canvas with block text. ----
class Page {
  readonly buf = Buffer.alloc(W * H * 3);

  constructor(bg: RGB) {
    for (let i = 0; i < W * H; i++) {
      this.buf[i * 3] = bg[0];
      this.buf[i * 3 + 1] = bg[1];
      this.buf[i * 3 + 2] = bg[2];
    }
  }

  put(x: number, y: number, c: RGB): void {
    if (x < 0 || y < 0 || x >= W || y >= H) return;
    const i = (y * W + x) * 3;
    this.buf[i] = c[0];
    this.buf[i + 1] = c[1];
    this.buf[i + 2] = c[2];
  }

  box(x: number, y: number, w: number, h: number, c: RGB): void {
    for (let yy = y; yy < y + h; yy++) {
      for (let xx = x; xx < x + w; xx++) this.put(xx, yy, c);
    }
  }

  hline(x: number, y: number, w: number, c: RGB, t = 1): void {
    this.box(x, y, w, t, c);
  }

  edge(x: number, y: number, w: number, h: number, c: RGB, t = 1): void {
    this.box(x, y, w, t, c);
    this.box(x, y + h - t, w, t, c);
    this.box(x, y, t, h, c);
    this.box(x + w - t, y, t, h, c);
  }

  glyph(ch: string, x: number, y: number, s: number, c: RGB): void {
    const g = FONT[ch] ?? FONT[' '];
    for (let row = 0; row < GH; row++) {
      for (let col = 0; col < GW; col++) {
        if (g[row][col] === '#') this.box(x + col * s, y + row * s, s, s, c);
      }
    }
  }

  text(str: string, x: number, y: number, sc: number, c: RGB): void {
    const upper = str.toUpperCase();
    for (let i = 0; i < upper.length; i++) {
      this.glyph(upper[i], x + i * ADV * sc, y, sc, c);
    }
  }

  textW(str: string, sc: number): number {
    return str.length * ADV * sc - sc;
  }

  center(str: string, cx: number, y: number, sc: number, c: RGB): void {
    this.text(str, cx - Math.floor(this.textW(str, sc) / 2), y, sc, c);
  }

  wrap(str: string, maxW: number, sc: number): string[] {
    const words = str.toUpperCase().split(' ');
    const lines: string[] = [];
    let cur = '';
    for (const word of words) {
      const trial = cur === '' ? word : cur + ' ' + word;
      if (this.textW(trial, sc) <= maxW || cur === '') {
        cur = trial;
      } else {
        lines.push(cur);
        cur = word;
      }
    }
    if (cur !== '') lines.push(cur);
    return lines;
  }

  // Wrapped paragraph; returns the y just below its last line.
  para(str: string, x: number, y: number, maxW: number, sc: number, c: RGB, lead = 2): number {
    let yy = y;
    for (const line of this.wrap(str, maxW, sc)) {
      this.text(line, x, yy, sc, c);
      yy += GH * sc + lead;
    }
    return yy;
  }
}

// ---- The front page: Friday 27 November 2026 ----
interface Fallout {
  head: string;
  deck: string;
}

function frontPage(): Page {
  const p = new Page(PAPER);

  p.edge(12, 12, 1000, 1000, INK, 4);

  // Masthead band.
  p.box(28, 28, 968, 72, NAVY);
  p.center('THE DAY IN ONE IMAGE', 512, 50, 4, PAPER);
  p.center('FRIDAY 27 NOVEMBER 2026', 512, 112, 2, RED);
  p.hline(44, 138, 936, INK, 3);

  // Kicker + headline.
  p.text('BLACK SEA - UKRAINE', 48, 154, 2, RED);
  p.text('RUSSIA HITS TWO', 48, 182, 5, INK);
  p.text('GRAIN SHIPS OFF', 48, 225, 5, INK);
  p.text('ODESA', 48, 268, 5, INK);

  // Lead deck, left column.
  const deckEnd = p.para(
    "Russia attacked two foreign cargo ships carrying more than 100,000 metric tons of grain overnight near Ukraine's Black Sea port of Odesa, Prime Minister Sergiy Koretskyi said on Thursday.",
    48,
    322,
    560,
    2,
    INK,
    4,
  );
  p.para(
    'Koretskyi did not say where the grain originated or where the vessels had loaded their cargo.',
    48,
    deckEnd + 10,
    560,
    2,
    INK,
    4,
  );

  // Grain exports chart, right column.
  const cx = 636;
  const cy = 182;
  const cw = 340;
  const ch = 300;
  p.box(cx, cy, cw, ch, PANEL);
  p.edge(cx, cy, cw, ch, INK, 3);
  p.text('GRAIN EXPORTS', cx + 24, cy + 18, 2, INK);
  p.text('MILLION TONS - JULY TO JUNE', cx + 24, cy + 44, 1, GREY);
  const barX = cx + 24;
  const barW = cw - 48;
  p.text('LAST YEAR - 11.5M TONS', barX, cy + 76, 1, INK);
  p.box(barX, cy + 92, Math.round((11.5 / 11.5) * barW), 30, NAVY);
  p.text('THIS SEASON - 7.6M TONS', barX, cy + 136, 1, INK);
  p.box(barX, cy + 152, Math.round((7.6 / 11.5) * barW), 30, RED);
  p.para(
    'Down by a third from the same period a year earlier, official data show.',
    barX,
    cy + 200,
    barW,
    1,
    INK,
    2,
  );
  p.text('SOURCE: UKRAINE OFFICIAL DATA', barX, cy + ch - 26, 1, GREY);

  // The fallout: four short items in a two-by-two grid.
  p.hline(48, 502, 928, INK, 3);
  p.text('THE FALLOUT', 48, 518, 2, RED);
  const items: Fallout[] = [
    {
      head: 'PORTS ALL BUT SHUT',
      deck: 'Grain shipments from Odesa have all but stopped since late July, after Russia sharply stepped up attacks on terminals and merchant ships.',
    },
    {
      head: '90% ONCE VIA ODESA',
      deck: "Before the escalation, the three ports in the Odesa hub handled about 90% of Ukraine's farm and steel exports.",
    },
    {
      head: 'OWNERS STAY AWAY',
      deck: 'Kyiv has not formally banned port operations, but shipowners avoid the ports and soaring insurance costs deter traders.',
    },
    {
      head: 'GRAIN REROUTED',
      deck: 'Exports are redirected to Danube River ports or by rail over land borders. 429 grain wagons rolled toward Odesa on Nov 12-18, four times the week before.',
    },
  ];
  const colX = [48, 526];
  const colW = 450;
  const rowY = [548, 668];
  items.forEach((item, i) => {
    const x = colX[i % 2];
    const y = rowY[Math.floor(i / 2)];
    p.text(item.head, x, y, 2, INK);
    p.hline(x, y + 22, 60, GOLD, 3);
    p.para(item.deck, x, y + 34, colW, 1, INK, 2);
  });

  // The other side, full width.
  p.text('MOSCOW SAYS', 48, 740, 1, RED);
  p.text('RUSSIA SAYS IT DOES NOT ATTACK CIVILIAN TARGETS.', 48, 754, 2, INK);

  // By the numbers: four stat boxes.
  p.text('BY THE NUMBERS', 48, 800, 2, RED);
  const stats: Array<{ big: string; small: string }> = [
    { big: '100,000+', small: 'TONS OF GRAIN ABOARD' },
    { big: '90%', small: 'OF EXPORTS VIA ODESA' },
    { big: '7.6M', small: 'MILLION TONS THIS SEASON' },
    { big: '429', small: 'GRAIN WAGONS NOV 12-18' },
  ];
  const boxW = 226;
  const boxH = 76;
  const boxY = 826;
  stats.forEach((stat, i) => {
    const bx = 48 + i * (boxW + 8);
    p.box(bx, boxY, boxW, boxH, PANEL);
    p.edge(bx, boxY, boxW, boxH, INK, 2);
    p.center(stat.big, bx + boxW / 2, boxY + 12, 3, INK);
    p.center(stat.small, bx + boxW / 2, boxY + 50, 1, GREY);
  });

  // Footer.
  p.hline(48, 926, 928, INK, 2);
  p.center(
    'LEAD STORY FIRST REPORTED THURSDAY 26 NOVEMBER 2026 - SOURCE: REUTERS',
    512,
    942,
    1,
    GREY,
  );

  return p;
}

function main(): void {
  // The grader runs with a read-only repo and MAKEFUN_OUTPUT_DIR=/output, so
  // write there when it is set; local runs keep the file next to the code.
  const outDir = process.env.MAKEFUN_OUTPUT_DIR || process.cwd();
  mkdirSync(outDir, { recursive: true });
  const png = encodePng(frontPage().buf);
  for (const name of ['entry.png', 'news-image-20261127.png']) {
    const outPath = join(outDir, name);
    writeFileSync(outPath, png);
    console.log(`wrote ${outPath} (${png.length} bytes)`);
  }
}

main();
