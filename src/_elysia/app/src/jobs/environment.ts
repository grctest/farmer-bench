/** Builds the child-process environment allowlist for FarmBench CLI jobs. */
const ENV_PREFIXES = ['FARMBENCH_', 'OLLAMA_'];
const ENV_KEYS = [
  'PATH',
  'HOME',
  'TMPDIR',
  'LANG',
  'LC_ALL',
  'TZ',
  'OPENROUTER_API_KEY',
  'OPENCODE_API_KEY',
];

// @lat: [[operator-dashboard#Jobs and live events#Job commands and environment]]
export function childEnvironment(
  dataDir: string,
  source: Record<string, string | undefined> = process.env,
): Record<string, string> {
  const env: Record<string, string> = {};
  for (const [key, value] of Object.entries(source)) {
    if (value === undefined) continue;
    if (
      ENV_KEYS.includes(key) ||
      ENV_PREFIXES.some((prefix) => key.startsWith(prefix))
    ) {
      env[key] = value;
    }
  }
  env['FARMBENCH_DATA_DIR'] = dataDir;
  return env;
}
