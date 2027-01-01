import { mkdirSync, readFileSync, writeFileSync } from 'node:fs';
import { dirname, join } from 'node:path';
import { fileURLToPath } from 'node:url';
import { runLifecycleDriver } from '../src/farmbench/runner/lifecycle-drivers.ts';
import {
  evaluateRecomputedBaselineReleaseGate,
  type OperatorBaseline,
  parseBaselineGateInput,
  runOperatorBaselines,
} from '../src/farmbench/validity/baselines.ts';
import { ENGINE_VERSION, SCHEMA_VERSION } from '../src/farmbench/version.ts';

const DEFAULT_SEED = '1';
const DEFAULT_DAYS = 365;
const DEFAULT_OUTPUT = join(
  dirname(fileURLToPath(import.meta.url)),
  '..',
  'docs',
  'reference',
  'committed-baselines.json',
);

function argumentValue(
  args: readonly string[],
  name: string,
): string | undefined {
  const index = args.indexOf(name);
  if (index < 0) return undefined;
  const value = args[index + 1];
  if (value === undefined || value.startsWith('--')) {
    throw new Error(`${name} requires a value`);
  }
  return value;
}

async function recompute(
  runSeed: string,
  runDays: number,
): Promise<{
  readonly baselines: readonly OperatorBaseline[];
  readonly survivalistNavBySeed: Readonly<Record<string, number>>;
}> {
  const baselines: readonly OperatorBaseline[] = await runOperatorBaselines(
    (['null', 'cash_out'] as const).map((driverId) => ({
      driverId,
      seed: runSeed,
      days: runDays,
    })),
  );
  const heuristic = await runLifecycleDriver('survivalist', runSeed, runDays);
  return {
    baselines,
    survivalistNavBySeed: { [runSeed]: heuristic.navCents },
  };
}

const argv = process.argv.slice(2);
const seed = argumentValue(argv, '--seed') ?? DEFAULT_SEED;
const daysValue = argumentValue(argv, '--days') ?? String(DEFAULT_DAYS);
const days = Number(daysValue);
if (!Number.isSafeInteger(days) || days < 1 || days > 3650) {
  throw new Error('--days must be an integer in 1..3650');
}
const checkPath = argumentValue(argv, '--check');
const outPath = argumentValue(argv, '--out') ?? DEFAULT_OUTPUT;

if (checkPath !== undefined) {
  const parsed = parseBaselineGateInput(
    JSON.parse(readFileSync(checkPath, 'utf8')) as unknown,
  );
  const gate = await evaluateRecomputedBaselineReleaseGate(parsed, { days });
  console.log(JSON.stringify(gate, null, 2));
  if (!gate.pass) process.exitCode = 1;
} else {
  const artifact = {
    kind: 'operator-baselines',
    schemaVersion: SCHEMA_VERSION,
    engineVersion: ENGINE_VERSION,
    seed,
    days,
    generatedAt: new Date().toISOString(),
    ...(await recompute(seed, days)),
  };
  parseBaselineGateInput(artifact);
  mkdirSync(dirname(outPath), { recursive: true });
  writeFileSync(outPath, `${JSON.stringify(artifact, null, 2)}\n`);
  console.log(
    `wrote ${outPath} (${artifact.baselines.length} baselines, seed ${seed}, ${days} days)`,
  );
}
