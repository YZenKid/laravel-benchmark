// Collapse the k6 summary exports into one deterministic summary for the chart.
import fs from 'node:fs';
import path from 'node:path';

const here = path.dirname(new URL(import.meta.url).pathname);
const results = path.join(here, 'results');
const names = ['php', 'go', 'rust'];
const RUNS = Number(process.env.RUNS || 7);
const median = xs => {
  const s = [...xs].sort((a, b) => a - b);
  const m = Math.floor(s.length / 2);
  return s.length % 2 ? s[m] : (s[m - 1] + s[m]) / 2;
};
const round = (x, d = 2) => +x.toFixed(d);

const summary = { generated: new Date().toISOString(), profile: { vus: 12, duration: '12s', runs: RUNS }, stacks: {} };

for (const name of names) {
  const runs = [];
  for (let i = 1; i <= RUNS; i++) {
    const f = path.join(results, `${name}-run${i}.json`);
    if (!fs.existsSync(f)) throw new Error(`missing ${f}`);
    const j = JSON.parse(fs.readFileSync(f, 'utf8'));
    runs.push({
      rps: j.metrics?.http_reqs?.rate ?? NaN,
      requests: j.metrics?.http_reqs?.count ?? NaN,
      avgMs: j.metrics?.http_req_duration?.avg ?? NaN,
      p95Ms: j.metrics?.['http_req_duration["p(95)"]']?.value ?? j.metrics?.http_req_duration?.['p(95)'] ?? NaN,
      failed: j.metrics?.http_req_failed?.value ?? NaN,
      checks: j.metrics?.checks?.value ?? NaN,
    });
  }
  const pick = key => round(median(runs.map(r => r[key])));
  summary.stacks[name] = {
    rps: pick('rps'),
    avgMs: pick('avgMs'),
    p95Ms: pick('p95Ms'),
    failedRate: pick('failed'),
    checkRate: pick('checks'),
    runs,
  };
}

const buildFile = path.join(results, 'build-times.json');
if (fs.existsSync(buildFile)) {
  const build = JSON.parse(fs.readFileSync(buildFile, 'utf8'));
  summary.builds = build.stacks;
}

const fastest = [...names].sort((a, b) => summary.stacks[b].rps - summary.stacks[a].rps)[0];
summary.fastest = fastest;
fs.writeFileSync(path.join(results, 'summary.json'), JSON.stringify(summary, null, 2));
console.log(JSON.stringify(summary.stacks, null, 2));
console.log('fastest:', fastest);
