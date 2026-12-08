import { spawnSync } from 'node:child_process';

/**
 * Strips any case/hyphen variant of the legacy npm_config_cache_dir /
 * npm_config_cache-dir environment variable (which POSIX `sh unset` cannot
 * delete when hyphenated) while migrating its value into npm_config_cache
 * so Vercel's build cache stays intact with zero npm 11 deprecation warnings.
 */
const env = { ...process.env };
let migratedCache = env.npm_config_cache || env.NPM_CONFIG_CACHE || '';

for (const key of Object.keys(env)) {
  if (/^npm_config_cache[-_]dir$/i.test(key)) {
    if (!migratedCache && env[key]) {
      migratedCache = env[key];
    }
    delete env[key];
  }
}

if (migratedCache && !env.npm_config_cache && !env.NPM_CONFIG_CACHE) {
  env.npm_config_cache = migratedCache;
}

const args = process.argv.slice(2);
const isWin = process.platform === 'win32';
const result = spawnSync(isWin ? 'npm.cmd' : 'npm', args, {
  stdio: 'inherit',
  env,
  shell: isWin,
});

process.exit(result.status ?? 1);
