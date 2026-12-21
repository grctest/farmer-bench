/**
 * Caller-presence check for prompt-named helpers (cross-system F-03/B1).
 *
 * Theory: a prompt-named helper counts as an implemented consequence only
 * with at least one live production caller. A caller is a tool entry
 * (tools/registry/** invoke closure), a Night-tick system step
 * (engine/systems.ts and the per-domain tick helpers it assembles), the
 * runner dispatcher/registry wiring, or any other live engine caller.
 * Observation/advisory reads, barrel re-exports, tests, and same-file
 * references do not count. Advisory-only readouts stay on the allowlist
 * instead of being wired into cash.
 *
 * The declared list below is the prompt-named set traced in the
 * consequence audits. The script reports orphans and exits non-zero on
 * unexpected (non-advisory) orphans. It is intentionally not wired into
 * the package.json check chain; see the wiring recommendation in
 * plans/28-authorized-probe.md.
 */
import { readdirSync, readFileSync } from 'node:fs';
import { join, relative, resolve } from 'node:path';

const ROOT = resolve(import.meta.dir, '..');
const SRC = join(ROOT, 'src', 'farmbench');

interface DeclaredHelper {
  readonly symbol: string;
  readonly file: string;
}

const DECLARED: readonly DeclaredHelper[] = [
  {
    symbol: 'feedConversionAtWeight',
    file: 'src/farmbench/engine/livestock-growth.ts',
  },
  {
    symbol: 'speciesStageReport',
    file: 'src/farmbench/engine/livestock-growth.ts',
  },
  { symbol: 'gainPerKgFeed', file: 'src/farmbench/engine/livestock-ration.ts' },
  {
    symbol: 'herdRationStatus',
    file: 'src/farmbench/engine/livestock-ration.ts',
  },
  {
    symbol: 'meatChickenGrade',
    file: 'src/farmbench/engine/livestock-processing.ts',
  },
  { symbol: 'fishGrade', file: 'src/farmbench/engine/animal-enterprises.ts' },
  { symbol: 'sellFish', file: 'src/farmbench/engine/animal-enterprises.ts' },
  {
    symbol: 'harvestFishPond',
    file: 'src/farmbench/engine/animal-enterprises.ts',
  },
  {
    symbol: 'buyerChannelGate',
    file: 'src/farmbench/engine/apiary-quality.ts',
  },
  {
    symbol: 'lotConsumptionBlock',
    file: 'src/farmbench/engine/food-safety.ts',
  },
  {
    symbol: 'livestockSaleGate',
    file: 'src/farmbench/engine/livestock-sale-gate.ts',
  },
  {
    symbol: 'advanceHerdForTick',
    file: 'src/farmbench/engine/livestock-tick.ts',
  },
  {
    symbol: 'settleMortality',
    file: 'src/farmbench/engine/livestock-tick-helpers.ts',
  },
  {
    symbol: 'herdDecisionProjection',
    file: 'src/farmbench/engine/observe-alerts.ts',
  },
  { symbol: 'effectiveGradeForLot', file: 'src/farmbench/engine/drying.ts' },
];

/**
 * Advisory-only readouts: spec 24 section 10 prices meat by grade, not by a
 * separate FCR settlement line, so these two stay documented orphans.
 */
const ADVISORY: ReadonlySet<string> = new Set([
  'src/farmbench/engine/livestock-ration.ts:gainPerKgFeed',
  'src/farmbench/engine/livestock-ration.ts:herdRationStatus',
]);

function walk(dir: string): string[] {
  const out: string[] = [];
  for (const entry of readdirSync(dir, { withFileTypes: true })) {
    const path = join(dir, entry.name);
    if (entry.isDirectory()) out.push(...walk(path));
    else if (entry.isFile() && entry.name.endsWith('.ts')) out.push(path);
  }
  return out;
}

function callerKind(relativePath: string): string {
  if (relativePath.includes('tools/registry')) return 'tool entry';
  if (relativePath.includes('runner/dispatcher')) return 'dispatcher';
  if (relativePath.includes('tools/registry.ts')) return 'registry';
  if (
    relativePath.includes('engine/systems.ts') ||
    relativePath.includes('livestock-tick') ||
    relativePath.includes('animal-enterprises.ts') ||
    relativePath.includes('finance-system') ||
    relativePath.includes('market-system') ||
    relativePath.includes('bees.ts')
  ) {
    return 'Night tick';
  }
  if (relativePath.includes('engine/observe')) return 'observation';
  return 'live engine caller';
}

const productionFiles = [...walk(SRC), ...walk(join(ROOT, 'scripts'))].filter(
  (file) => !file.includes('/tests/') && !file.endsWith('.test.ts'),
);
const tokens = new Map(
  productionFiles.map((file) => [
    file,
    new Set(
      readFileSync(file, 'utf8').match(/[A-Za-z_$][A-Za-z0-9_$]*/g) ?? [],
    ),
  ]),
);

interface Orphan {
  readonly key: string;
  readonly advisory: boolean;
}

const orphans: Orphan[] = [];
for (const declared of DECLARED) {
  const definingAbs = resolve(ROOT, declared.file);
  let definingText: string;
  try {
    definingText = readFileSync(definingAbs, 'utf8');
  } catch {
    console.error(`missing defining file: ${declared.file}`);
    process.exit(1);
  }
  if (!definingText.includes(declared.symbol)) {
    console.error(`symbol not found: ${declared.file}:${declared.symbol}`);
    process.exit(1);
  }
  const callers = productionFiles.filter(
    (candidate) =>
      candidate !== definingAbs &&
      tokens.get(candidate)?.has(declared.symbol) === true,
  );
  const key = `${declared.file}:${declared.symbol}`;
  if (callers.length === 0) {
    orphans.push({ key, advisory: ADVISORY.has(key) });
  } else {
    const kinds = [
      ...new Set(
        callers.map((file) =>
          callerKind(relative(ROOT, file).replaceAll('\\', '/')),
        ),
      ),
    ];
    const examples = callers
      .slice(0, 5)
      .map((file) => relative(ROOT, file).replaceAll('\\', '/'));
    console.log(
      `ok ${key} <- ${callers.length} caller(s) [${kinds.join(', ')}] e.g. ${examples.join(', ')}`,
    );
  }
}

if (orphans.length === 0) {
  console.log(
    `Caller-presence check passed (${DECLARED.length} declared helpers).`,
  );
} else {
  for (const orphan of orphans) {
    console.error(
      `${orphan.advisory ? 'advisory' : 'orphan'} helper has no live caller: ${orphan.key}`,
    );
  }
  if (orphans.some((orphan) => !orphan.advisory)) {
    console.error(
      'Wire the helper into a production caller or add it to the advisory allowlist.',
    );
    process.exit(1);
  } else {
    console.log(
      `Caller-presence check passed with ${orphans.length} advisory orphan(s).`,
    );
  }
}
