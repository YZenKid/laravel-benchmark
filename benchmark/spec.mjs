// Writes benchmark/results/spec.json: the environment the request benchmark ran in.
// Used for the spec section of the naskah. Run after run.sh (or on its own).
import { execFileSync } from 'node:child_process';
import fs from 'node:fs';
import os from 'node:os';
import path from 'node:path';

const root = path.resolve(path.dirname(new URL(import.meta.url).pathname), '..');
const out = path.join(root, 'benchmark', 'results', 'spec.json');
const sh = (cmd, args) => { try { return execFileSync(cmd, args, { encoding: 'utf8', stdio: ['ignore', 'pipe', 'ignore'] }).trim(); } catch { return null; } };

const cpuModel = (fs.readFileSync('/proc/cpuinfo', 'utf8').match(/model name\s*:\s*(.+)/) || [])[1];
const stacks = {
  php: { repo: 'repos/laravel', image: 'laravel-bench-php', versionCmd: ['php', ['-v']] },
  go: { repo: 'repos/go', image: 'laravel-bench-go', versionCmd: ['go', ['version']] },
  rust: { repo: 'repos/rust', image: 'laravel-bench-rust', versionCmd: ['rustc', ['--version']] },
};

const spec = {
  generated: new Date().toISOString(),
  host: {
    cpuModel,
    logicalCpus: os.cpus().length,
    memoryGiB: +(os.totalmem() / 2 ** 30).toFixed(1),
    kernel: sh('uname', ['-r']),
    loadAvgAtSpec: fs.readFileSync('/proc/loadavg', 'utf8').split(' ').slice(0, 3).join(' '),
  },
  docker: {
    version: sh('docker', ['version', '--format', '{{.Server.Version}}']),
    storageDriver: sh('docker', ['info', '--format', '{{.Driver}}']),
    limitsPerContainer: { cpus: 1, memory: '1g', memorySwap: '1g' },
    publishedOn: '127.0.0.1 (host ports 9101-9103, container port 8080)',
  },
  k6: { version: sh(path.join(root, '.tools/k6-v2.4.0-linux-amd64/k6'), ['version']) },
  profile: { vus: 12, duration: '12s', runsPerStack: 7, endpoints: { php: '/benchmark', go: '/api/benchmark', rust: '/benchmark' } },
  stacks: {},
};

for (const [name, s] of Object.entries(stacks)) {
  const repoDir = path.join(root, s.repo);
  spec.stacks[name] = {
    commit: sh('git', ['-C', repoDir, 'log', '-1', '--format=%h %s']),
    image: s.image,
    imageId: sh('docker', ['image', 'inspect', '--format', '{{.Id}}', s.image]),
    toolchainInImage: sh('docker', ['run', '--rm', '--entrypoint', s.versionCmd[0], s.image, ...s.versionCmd[1]]),
  };
}

fs.writeFileSync(out, JSON.stringify(spec, null, 2) + '\n');
console.log('wrote', out);
