// Build time benchmark: first build with empty caches, then rebuild with caches.
// Each stack gets its own project-local cache dirs so the user's global caches
// are never deleted. Run: node benchmark/build.mjs
import { spawnSync } from 'node:child_process';
import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';

const here = path.dirname(fileURLToPath(import.meta.url));
const root = path.resolve(here, '..');
const results = path.join(here, 'results');
const goBin = path.join(root, '.tools/go/bin/go');
const pathWithGo = `${path.join(root, '.tools/go/bin')}:${process.env.PATH}`;
const TIMEOUT = 30 * 60 * 1000;
fs.mkdirSync(results, { recursive: true });

function run(label, command, args, env, cwd) {
  console.log(`  ${label}: ${command} ${args.join(' ')}`);
  const start = Date.now();
  const r = spawnSync(command, args, {
    cwd,
    env: { ...process.env, ...env },
    encoding: 'utf8',
    timeout: TIMEOUT,
    maxBuffer: 16 * 1024 * 1024,
  });
  const seconds = +((Date.now() - start) / 1000).toFixed(2);
  if (r.error || r.status !== 0) {
    const tail = (r.stderr || r.stdout || String(r.error || '')).slice(-2000);
    throw new Error(`${label} failed after ${seconds}s (status ${r.status}):\n${tail}`);
  }
  console.log(`  ${label}: ${seconds}s`);
  return seconds;
}

const out = { generated: new Date().toISOString(), definition: {}, stacks: {} };
out.definition = {
  cold: 'Build artifacts and all dependency caches for this stack removed before the command runs.',
  warm: 'Same build command run again immediately, with the caches produced by the cold build.',
};

// PHP: composer install, local Composer cache only.
{
  const repo = path.join(root, 'repos/laravel');
  const vendor = path.join(repo, 'vendor');
  const cache = path.join(root, '.tools/composer-cache');
  const env = { COMPOSER_CACHE_DIR: cache };
  const args = ['install', '--no-dev', '--no-interaction', '--prefer-dist', '--no-progress'];

  fs.rmSync(vendor, { recursive: true, force: true });
  fs.rmSync(cache, { recursive: true, force: true });
  fs.mkdirSync(cache, { recursive: true });
  console.log('=== php ===');
  const cold = run('cold', 'composer', args, env, repo);

  fs.rmSync(vendor, { recursive: true, force: true });
  const warm = run('warm', 'composer', args, env, repo);
  out.stacks.php = { command: 'composer install --no-dev --prefer-dist', cold, warm };
}

// Go: module download + build, local GOMODCACHE and GOCACHE.
{
  const repo = path.join(root, 'repos/go');
  const modcache = path.join(root, '.tools/go-modcache');
  const buildcache = path.join(root, '.tools/go-buildcache');
  const binary = path.join(root, '.tools/laravel-go-app');
  const env = { PATH: pathWithGo, GOMODCACHE: modcache, GOCACHE: buildcache, GOTOOLCHAIN: 'local' };

  fs.rmSync(modcache, { recursive: true, force: true });
  fs.rmSync(buildcache, { recursive: true, force: true });
  fs.mkdirSync(modcache, { recursive: true });
  fs.mkdirSync(buildcache, { recursive: true });
  console.log('=== go ===');
  const download = run('cold download', goBin, ['mod', 'download'], env, repo);
  const compile = run('cold build', goBin, ['build', '-o', binary, '.'], env, repo);
  const warm = run('warm build', goBin, ['build', '-o', binary, '.'], env, repo);
  out.stacks.go = {
    command: 'go mod download && go build',
    cold: +(download + compile).toFixed(2),
    warm,
    coldDownload: download,
    coldCompile: compile,
  };
}

// Rust: cargo build --release, isolated CARGO_HOME and target dir.
{
  const repo = path.join(root, 'repos/rust');
  const cargoHome = path.join(root, '.tools/cargo-home');
  const target = path.join(root, '.tools/rust-target');
  const env = { CARGO_HOME: cargoHome, CARGO_TARGET_DIR: target };
  const args = ['build', '--release', '--locked'];

  fs.rmSync(cargoHome, { recursive: true, force: true });
  fs.rmSync(target, { recursive: true, force: true });
  fs.mkdirSync(cargoHome, { recursive: true });
  console.log('=== rust ===');
  const cold = run('cold', 'cargo', args, env, repo);
  const warm = run('warm', 'cargo', args, env, repo);
  out.stacks.rust = { command: 'cargo build --release --locked', cold, warm };
}

const file = path.join(results, 'build-times.json');
fs.writeFileSync(file, JSON.stringify(out, null, 2));
console.log('saved', file);
console.log(JSON.stringify(out.stacks, null, 2));
