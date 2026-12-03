// Draw the 7-run result as one PNG: median bar, min-max whisker, one dot per run.
// Reads benchmark/results/summary.json, writes results/chart-rps.svg and chart-rps.png.
import fs from 'node:fs';
import path from 'node:path';
import { execFileSync } from 'node:child_process';
import { fileURLToPath } from 'node:url';

const here = path.dirname(fileURLToPath(import.meta.url));
const results = path.join(here, 'results');
const summary = JSON.parse(fs.readFileSync(path.join(results, 'summary.json'), 'utf8'));

const stacks = [
  { key: 'php', label: 'Laravel PHP', color: '#1E4E8C' },
  { key: 'go', label: 'Laravel Go', color: '#D9381E' },
  { key: 'rust', label: 'Laravel Rust', color: '#1B6B44' },
];

const W = 1600;
const H = 960;
const left = 150;
const right = 60;
const top = 200;
const bottom = 200;
const plotW = W - left - right;
const plotH = H - top - bottom;
// One fixed scale for all three bars, sized to the largest run (rounded up to 10,000).
const allRuns = Object.values(summary.stacks).flatMap(s => s.runs.map(r => r.rps));
const yMax = Math.ceil(Math.max(...allRuns) / 10000) * 10000;
const step = yMax / 4;
const yOf = v => top + plotH - (v / yMax) * plotH;
const slot = plotW / stacks.length;
const barW = 220;
const fmt = n => Math.round(n).toLocaleString('en-US');

const out = [];
out.push(`<svg xmlns="http://www.w3.org/2000/svg" width="${W}" height="${H}" viewBox="0 0 ${W} ${H}">`);
out.push(`<rect width="${W}" height="${H}" fill="#F3EFE6"/>`);
out.push(`<text x="${left}" y="95" font-family="DejaVu Sans, sans-serif" font-size="46" font-weight="bold" fill="#141414">Request per detik, 7 run k6</text>`);
out.push(`<text x="${left}" y="140" font-family="DejaVu Sans, sans-serif" font-size="26" fill="#524E46">Bar = median. Garis = min sampai max. Titik = satu run. 12 VU, 12 detik per run.</text>`);

for (let t = 0; t <= yMax; t += step) {
  const yy = yOf(t);
  out.push(`<line x1="${left}" y1="${yy}" x2="${W - right}" y2="${yy}" stroke="#141414" stroke-opacity="0.12" stroke-width="2"/>`);
  out.push(`<text x="${left - 16}" y="${yy + 9}" text-anchor="end" font-family="DejaVu Sans, sans-serif" font-size="24" fill="#524E46">${fmt(t)}</text>`);
}

stacks.forEach((s, i) => {
  const st = summary.stacks[s.key];
  const runs = st.runs.map(r => r.rps);
  const min = Math.min(...runs);
  const max = Math.max(...runs);
  const cx = left + slot * i + slot / 2;
  const x0 = cx - barW / 2;
  const yMed = yOf(st.rps);
  const yBase = yOf(0);

  out.push(`<rect x="${x0}" y="${yMed}" width="${barW}" height="${yBase - yMed}" fill="${s.color}" fill-opacity="0.85" stroke="#141414" stroke-width="3"/>`);
  out.push(`<line x1="${cx}" y1="${yOf(min)}" x2="${cx}" y2="${yOf(max)}" stroke="#141414" stroke-width="4"/>`);
  out.push(`<line x1="${cx - 30}" y1="${yOf(min)}" x2="${cx + 30}" y2="${yOf(min)}" stroke="#141414" stroke-width="4"/>`);
  out.push(`<line x1="${cx - 30}" y1="${yOf(max)}" x2="${cx + 30}" y2="${yOf(max)}" stroke="#141414" stroke-width="4"/>`);

  // Spread the dots horizontally with a fixed pattern so they do not overlap.
  const offsets = [-60, -40, -20, 0, 20, 40, 60];
  runs.forEach((r, j) => {
    const dx = offsets[j % offsets.length];
    out.push(`<circle cx="${cx + dx}" cy="${yOf(r)}" r="9" fill="#F3EFE6" stroke="#141414" stroke-width="3"/>`);
  });

  out.push(`<text x="${cx}" y="${yOf(max) - 26}" text-anchor="middle" font-family="DejaVu Sans, sans-serif" font-size="46" font-weight="bold" fill="${s.color}">${fmt(st.rps)}</text>`);
  out.push(`<text x="${cx}" y="${yBase + 60}" text-anchor="middle" font-family="DejaVu Sans, sans-serif" font-size="32" font-weight="bold" fill="#141414">${s.label}</text>`);
  out.push(`<text x="${cx}" y="${yBase + 100}" text-anchor="middle" font-family="DejaVu Sans, sans-serif" font-size="24" fill="#524E46">p95 ${st.p95Ms.toFixed(2)} ms · min ${fmt(min)} · max ${fmt(max)}</text>`);
});

out.push(`<text x="${left}" y="${H - 40}" font-family="DejaVu Sans, sans-serif" font-size="22" fill="#524E46">Docker, 1 core dan 1 GB per container. Angka mentah: benchmark/results/summary.json</text>`);
out.push(`</svg>`);

const svgPath = path.join(results, 'chart-rps.svg');
const pngPath = path.join(results, 'chart-rps.png');
fs.writeFileSync(svgPath, out.join('\n'));
execFileSync('convert', ['-background', '#F3EFE6', '-density', '96', svgPath, pngPath]);
console.log('wrote', svgPath, pngPath);
