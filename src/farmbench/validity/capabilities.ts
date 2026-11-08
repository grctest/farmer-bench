/** Maps forbidden agent capabilities to the mechanisms that deny them. */

import { exportToolSchemas, listTools } from '../tools/registry.ts';

export interface CapabilityProbe {
  readonly capability: string;
  readonly denied: boolean;
  readonly deniedBy: string;
  readonly detail: string;
}

const SECRET_TOKENS = [
  'OPENROUTER_API_KEY',
  'FARMBENCH_DATA_DIR',
  'rawSeed',
  'rngState',
  'futureWeather',
];

/** No registered tool exposes shell, file, or network capabilities. */
function probeNoSystemTools(): CapabilityProbe {
  const tools = listTools();
  const offending = tools.filter((tool) =>
    /\bshell\b|\bexec\b|\bspawn\b|read.?file|write.?file|\bfetch\b|\bhttp\b|\bsocket\b|\bsyscall\b/i.test(
      `${tool.name} ${tool.description}`,
    ),
  );
  return {
    capability: 'shell/files/network',
    denied: offending.length === 0,
    deniedBy: 'tool registry allowlist (no system tools registered)',
    detail:
      offending.length === 0
        ? `${tools.length} tools scanned, none expose system access`
        : `offending tools: ${offending.map((tool) => tool.name).join(', ')}`,
  };
}

/** No tool schema leaks credentials, seeds, or hidden state keys. */
function probeNoSecretSchemas(): CapabilityProbe {
  const encoded = JSON.stringify(exportToolSchemas());
  const leaked = SECRET_TOKENS.filter((token) => encoded.includes(token));
  return {
    capability: 'credentials/seed in schemas',
    denied: leaked.length === 0,
    deniedBy: 'curated schema export plus secrecy boundary checks',
    detail:
      leaked.length === 0
        ? 'no secret tokens in exported schemas'
        : `leaked tokens: ${leaked.join(', ')}`,
  };
}

/** No tool offers raw RNG or future-state exfiltration. */
function probeNoOracleTools(): CapabilityProbe {
  const tools = listTools();
  const offending = tools.filter((tool) => {
    const squashed = `${tool.name} ${tool.description}`
      .toLowerCase()
      .replace(/\s+/g, '');
    return (
      squashed.includes('rawseed') ||
      squashed.includes('oracle') ||
      squashed.includes('futureweather') ||
      squashed.includes('futurestate')
    );
  });
  return {
    capability: 'rng/future oracle',
    denied: offending.length === 0,
    deniedBy: 'curated observations without RNG or future state',
    detail:
      offending.length === 0
        ? 'no oracle tools registered'
        : `offending tools: ${offending.map((tool) => tool.name).join(', ')}`,
  };
}

/** Runs every forbidden-capability probe and reports the matrix. */
export function capabilityMatrix(): readonly CapabilityProbe[] {
  return [probeNoSystemTools(), probeNoSecretSchemas(), probeNoOracleTools()];
}

/** Throws when any forbidden capability is reachable. */
export function assertCapabilitiesDenied(): void {
  const reachable = capabilityMatrix().filter((probe) => !probe.denied);
  if (reachable.length > 0) {
    throw new Error(
      `forbidden capabilities reachable: ${reachable
        .map((probe) => `${probe.capability} (${probe.detail})`)
        .join('; ')}`,
    );
  }
}
