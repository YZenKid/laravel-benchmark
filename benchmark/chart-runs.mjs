// Draws every k6 run (1 to 7) as grouped bars: one group per run, one bar per stack.
// Reads benchmark/results/summary.json, writes results/chart-runs.svg and chart-runs.png.
// Run from anywhere: node benchmark/chart-runs.mjs (needs ImageMagick `convert` for the PNG).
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
const runCount = summary.profile.runs;

const W = 1800;
const H = 1000;
const left = 170;
const right = 60;
const top = 230;
const bottom = 170;
const plotW = W - left - right;
const plotH = H - top - bottom;
const yMax = 45000; // one fixed scale for every run and stack
const yOf = v => top + plotH - (v / yMax) * plotH;
const groupW = plotW / runCount;
const barW = 60;
const gap = 10;
const font = 'DejaVu Sans, sans-serif';
const fmt = n => Math.round(n).toLocaleString('en-US');

const out = [];
out.push(`<svg xmlns="http://www.w3.org/2000/svg" width="${W}" height="${H}" viewBox="0 0 ${W} ${H}">`);
out.push(`<rect width="${W}" height="${H}" fill="#F3EFE6"/>`);
out.push(`<text x="${left}" y="90" font-family="${font}" font-size="46" font-weight="bold" fill="#141414">Request per detik, per run (run 1 sampai 7)</text>`);
out.push(`<text x="${left}" y="135" font-family="${font}" font-size="26" fill="#524E46">Satu kelompok = satu run k6 (12 VU, 12 detik). Satu batang = satu stack. Garis putus-putus = median.</text>`);
out.push(`<text x="${left}" y="172" font-family="${font}" font-size="24" fill="#524E46">Container 1 core, 1 GB. Docker. Skala sama untuk semua run.</text>`);

for (let t = 0; t <= yMax; t += 10000) {
  const yy = yOf(t);
  out.push(`<line x1="${left}" y1="${yy}" x2="${W - right}" y2="${yy}" stroke="#141414" stroke-opacity="0.12" stroke-width="2"/>`);
  out.push(`<text x="${left - 16}" y="${yy + 9}" text-anchor="end" font-family="${font}" font-size="24" fill="#524E46">${fmt(t)}</text>`);
}

// Median reference lines, drawn behind the bars.
stacks.forEach(s => {
  const y = yOf(summary.stacks[s.key].rps);
  out.push(`<line x1="${left}" y1="${y}" x2="${W - right}" y2="${y}" stroke="${s.color}" stroke-width="3" stroke-dasharray="14 10" stroke-opacity="0.7"/>`);
});

for (let r = 0; r < runCount; r++) {
  const gx = left + groupW * r;
  const cx = gx + groupW / 2;
  const groupBarsW = stacks.length * barW + (stacks.length - 1) * gap;
  stacks.forEach((s, i) => {
    const rps = summary.stacks[s.key].runs[r].rps;
    const x = cx - groupBarsW / 2 + i * (barW + gap);
    const y = yOf(rps);
    out.push(`<rect x="${x}" y="${y}" width="${barW}" height="${yOf(0) - y}" fill="${s.color}" fill-opacity="0.9" stroke="#141414" stroke-width="2"/>`);
    out.push(`<text x="${x + barW / 2}" y="${y - 10}" text-anchor="middle" font-family="${font}" font-size="20" font-weight="bold" fill="#141414">${fmt(rps)}</text>`);
  });
  out.push(`<text x="${cx}" y="${yOf(0) + 50}" text-anchor="middle" font-family="${font}" font-size="30" font-weight="bold" fill="#141414">Run ${r + 1}</text>`);
}

// Legend with the median of each stack.
stacks.forEach((s, i) => {
  const lx = left + i * 420;
  const ly = H - 70;
  out.push(`<rect x="${lx}" y="${ly - 26}" width="30" height="30" fill="${s.color}" stroke="#141414" stroke-width="2"/>`);
  out.push(`<text x="${lx + 44}" y="${ly}" font-family="${font}" font-size="28" fill="#141414">${s.label}, median ${fmt(summary.stacks[s.key].rps)}</text>`);
});
out.push(`</svg>`);

const svgPath = path.join(results, 'chart-runs.svg');
const pngPath = path.join(results, 'chart-runs.png');
fs.writeFileSync(svgPath, out.join('\n'));
execFileSync('convert', ['-background', '#F3EFE6', '-density', '96', svgPath, pngPath]);
console.log('wrote', svgPath, pngPath);
