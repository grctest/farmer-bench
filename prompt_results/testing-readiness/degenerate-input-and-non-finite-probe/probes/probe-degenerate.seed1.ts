/** Fixed-seed (seed 1) numeric-safety probe for degenerate inputs and non-finite values. */
import { canonicalHash } from '/workspace/farmer-bench/src/farmbench/core/canonical.ts';
import {
  addSafeIntegers,
  allocateMoney,
  applyRatioHalfEven,
  assertNonNegativeInteger,
  assertSafeInteger,
  moneyFromCents,
  roundHalfEvenRatio,
} from '/workspace/farmer-bench/src/farmbench/core/money.ts';
import {
  assertFiniteNumber,
  roundHalfEven,
} from '/workspace/farmer-bench/src/farmbench/core/numerics.ts';
import { loadCatalogBundle } from '/workspace/farmer-bench/src/farmbench/catalog/loader.ts';
import { createRun, snapshot } from '/workspace/farmer-bench/src/farmbench/engine/facade.ts';
import {
  assertNavBreakdownReconciles,
  computeNav,
  scoreFarmRun,
} from '/workspace/farmer-bench/src/farmbench/engine/scoring.ts';
import { assertStateInvariants } from '/workspace/farmer-bench/src/farmbench/engine/state/invariants.ts';
import { buildStartingState } from '/workspace/farmer-bench/src/farmbench/engine/scenario.ts';
import {
  createSession,
  invokeTool,
} from '/workspace/farmer-bench/src/farmbench/runner/dispatcher.ts';
import { validateToolArgs } from '/workspace/farmer-bench/src/farmbench/runner/tool-validation.ts';
import { findTool } from '/workspace/farmer-bench/src/farmbench/tools/registry.ts';
import { createHarvestWorkOrder } from '/workspace/farmer-bench/src/farmbench/tools/registry-work-order-harvest.ts';

const seed = '1';
const bundle = await loadCatalogBundle();
const results: Record<string, unknown> = {};

function attempt(fn: () => unknown): { ok: boolean; value?: unknown; errorType?: string; message?: string } {
  try {
    return { ok: true, value: fn() };
  } catch (error) {
    return {
      ok: false,
      errorType: error instanceof Error ? error.name : typeof error,
      message: error instanceof Error ? error.message : String(error),
    };
  }
}

function finiteNumbers(value: unknown, path = '$'): string[] {
  const bad: string[] = [];
  if (typeof value === 'number') {
    if (!Number.isFinite(value)) bad.push(`${path}=${String(value)}`);
    return bad;
  }
  if (value === null || typeof value !== 'object') return bad;
  for (const [key, child] of Object.entries(value as Record<string, unknown>)) {
    bad.push(...finiteNumbers(child, `${path}.${key}`));
  }
  return bad;
}

// 1. Canonical hash integrity.
const hashCases: Record<string, unknown> = {
  nan: Number.NaN,
  infinity: Number.POSITIVE_INFINITY,
  negInfinity: Number.NEGATIVE_INFINITY,
  unsafeInteger: Number.MAX_SAFE_INTEGER + 1,
  hugeFloat: 1e308,
  negativeZero: -0,
  nestedNonFinite: { nested: { value: Number.NaN } },
  undefinedValue: undefined,
  bigintValue: 1n,
  functionValue: () => 1,
};
results.hash = Object.fromEntries(
  Object.entries(hashCases).map(([label, value]) => [
    label,
    attempt(() => canonicalHash(value)),
  ]),
);

// 2. Money and numerics guards.
results.money = {
  assertSafeIntegerNaN: attempt(() => assertSafeInteger(Number.NaN)),
  assertSafeIntegerInfinity: attempt(() => assertSafeInteger(Number.POSITIVE_INFINITY)),
  assertSafeIntegerUnsafe: attempt(() => assertSafeInteger(Number.MAX_SAFE_INTEGER + 1)),
  assertSafeIntegerFractional: attempt(() => assertSafeInteger(1.5)),
  assertNonNegativeIntegerNegative: attempt(() => assertNonNegativeInteger(-1)),
  addSafeIntegersOverflow: attempt(() => addSafeIntegers(Number.MAX_SAFE_INTEGER, 1)),
  roundHalfEvenRatioZeroDenominator: attempt(() => roundHalfEvenRatio(1n, 0n)),
  applyRatioHalfEvenZeroDenominator: attempt(() => applyRatioHalfEven(100, 1, 0)),
  allocateMoneyZeroWeights: attempt(() => allocateMoney(moneyFromCents(100), [0, 0])),
  allocateMoneyNaNWeight: attempt(() => allocateMoney(moneyFromCents(100), [Number.NaN])),
  assertFiniteNumberInfinity: attempt(() => assertFiniteNumber(Number.POSITIVE_INFINITY)),
  roundHalfEvenHuge: attempt(() => roundHalfEven(1e20)),
};

// 3. Schema-boundary probes (direct validateToolArgs + live dispatch).
type Probe = { tool: string; args: Record<string, unknown>; label: string };
const boundaryProbes: Probe[] = [
  { tool: 'buy_livestock', label: 'head NaN', args: { species: 'layer', head: Number.NaN } },
  { tool: 'buy_livestock', label: 'head Infinity', args: { species: 'layer', head: Number.POSITIVE_INFINITY } },
  { tool: 'buy_livestock', label: 'head fractional', args: { species: 'layer', head: 1.5 } },
  { tool: 'buy_livestock', label: 'head unsafe int', args: { species: 'layer', head: Number.MAX_SAFE_INTEGER + 1 } },
  { tool: 'buy_livestock', label: 'head negative', args: { species: 'layer', head: -1 } },
  { tool: 'file_acreage_report', label: 'acres NaN', args: { crop: 'corn', acres: Number.NaN, year: 0 } },
  { tool: 'file_acreage_report', label: 'acres Infinity', args: { crop: 'corn', acres: Number.POSITIVE_INFINITY, year: 0 } },
  { tool: 'file_acreage_report', label: 'acres fractional', args: { crop: 'corn', acres: 1.5, year: 0 } },
  { tool: 'file_acreage_report', label: 'acres unsafe int', args: { crop: 'corn', acres: Number.MAX_SAFE_INTEGER + 1, year: 0 } },
  { tool: 'harvest_field', label: 'fanRpm NaN', args: { fieldId: 'F-001', fanRpm: Number.NaN } },
  { tool: 'harvest_field', label: 'fanRpm Infinity', args: { fieldId: 'F-001', fanRpm: Number.POSITIVE_INFINITY } },
  { tool: 'harvest_field', label: 'forecastMinC NaN', args: { fieldId: 'F-001', forecastMinC: Number.NaN } },
  { tool: 'sell_product', label: 'quantityKg NaN', args: { product: 'milk', quantityKg: Number.NaN } },
  { tool: 'sell_product', label: 'quantityKg Infinity', args: { product: 'milk', quantityKg: Number.POSITIVE_INFINITY } },
  { tool: 'sell_product', label: 'quantityKg fractional kg', args: { product: 'milk', quantityKg: 1.5 } },
  { tool: 'sell_product', label: 'quantityKg unsafe int', args: { product: 'milk', quantityKg: Number.MAX_SAFE_INTEGER + 1 } },
  { tool: 'apply_manure', label: 'manure_kg NaN', args: { herd_id: 'H-001', field_id: 'F-001', manure_kg: Number.NaN, application_method: 'surface_broadcast' } },
  { tool: 'apply_manure', label: 'manure_kg Infinity', args: { herd_id: 'H-001', field_id: 'F-001', manure_kg: Number.POSITIVE_INFINITY, application_method: 'surface_broadcast' } },
  { tool: 'apply_manure', label: 'manure_kg fractional', args: { herd_id: 'H-001', field_id: 'F-001', manure_kg: 0.5, application_method: 'surface_broadcast' } },
  { tool: 'apply_manure', label: 'manure_kg unsafe int', args: { herd_id: 'H-001', field_id: 'F-001', manure_kg: Number.MAX_SAFE_INTEGER + 1, application_method: 'surface_broadcast' } },
];
results.boundary = [];
const run = await createRun({ seed });
const initialSnapshot = snapshot(run);
const navInitial = computeNav(run.state);
const navInitialReconciliation = attempt(() => assertNavBreakdownReconciles(navInitial));
for (const probe of boundaryProbes) {
  const tool = findTool(probe.tool);
  const direct = tool === undefined ? { ok: false, message: 'tool missing' } : attempt(() => validateToolArgs(tool, probe.args));
  const session = createSession(run);
  const before = snapshot(session.run);
  let envelope: Awaited<ReturnType<typeof invokeTool>> | undefined;
  let dispatchThrow: { errorType: string; message: string } | undefined;
  try {
    envelope = await invokeTool(session, probe.tool, probe.args);
  } catch (error) {
    dispatchThrow = {
      errorType: error instanceof Error ? error.name : typeof error,
      message: error instanceof Error ? error.message : String(error),
    };
  }
  const after = snapshot(session.run);
  results.boundary.push({
    tool: probe.tool,
    label: probe.label,
    argNames: Object.keys(probe.args),
    argValueKinds: Object.fromEntries(Object.entries(probe.args).map(([k, v]) => [k, typeof v === 'number' ? { isNaN: Number.isNaN(v), isFinite: Number.isFinite(v), value: String(v) } : typeof v])),
    directValidationOk: direct.ok === true ? (direct.value as { ok?: boolean })?.ok : false,
    directIssues: direct.ok === true ? (direct.value as { issues?: unknown })?.issues : direct.message,
    dispatchThrow,
    code: envelope?.code ?? null,
    status: envelope?.status ?? null,
    ok: envelope?.ok ?? null,
    stateHashUnchanged: before.stateHash === after.stateHash,
    navUnchanged: before.navCents === after.navCents,
    harnessErrors: session.harnessErrors.length,
    stateContainsNonFinite: finiteNumbers(session.run.state),
  });
}
results.initialSnapshot = initialSnapshot;
results.initialNav = { total: navInitial.total, reconciliation: navInitialReconciliation };

// 4. Empty-herd probes on a funded opening state.
const opening = buildStartingState(bundle);
const emptyHerdState = structuredClone(opening);
const herd = emptyHerdState.livestock[0];
if (herd === undefined) throw new Error('missing starting herd');
herd.head = 0;
herd.healthPct = 100;
results.emptyHerd = {
  invariants: attempt(() => assertStateInvariants(emptyHerdState)),
  nav: attempt(() => computeNav(emptyHerdState)),
  navReconciles: attempt(() => assertNavBreakdownReconciles(computeNav(emptyHerdState))),
  hash: attempt(() => canonicalHash(emptyHerdState)),
};
const emptyHerdNav = results.emptyHerd.nav as { ok: boolean; value?: { total?: number } };
if (emptyHerdNav.ok && emptyHerdNav.value !== undefined) {
  results.emptyHerd.navFinite = finiteNumbers(emptyHerdNav.value);
}

// 5. Zero-acre field probes.
const zeroAcreState = structuredClone(opening);
const zeroField = zeroAcreState.fields[0];
if (zeroField === undefined) throw new Error('missing starting field');
zeroField.acres = 0;
const zeroAcreNav = attempt(() => computeNav(zeroAcreState));
results.zeroAcreField = {
  invariants: attempt(() => assertStateInvariants(zeroAcreState)),
  nav: zeroAcreNav,
  navFinite: zeroAcreNav.ok ? finiteNumbers(zeroAcreNav.value) : null,
  hash: attempt(() => canonicalHash(zeroAcreState)),
  workOrderCreation: attempt(() =>
    createHarvestWorkOrder(zeroAcreState, { fieldId: zeroField.id }, { catalog: bundle }),
  ),
};

// 6. Score integrity after degenerate states and rejected probes.
const scoreZeroAcre = attempt(() => scoreFarmRun(opening, zeroAcreState, 'completed'));
results.score = {
  openingVsSelf: attempt(() => {
    const score = scoreFarmRun(opening, opening, 'completed');
    return {
      finiteOpening: finiteNumbers(score.opening),
      finiteTerminal: finiteNumbers(score.terminal),
      finiteBases: finiteNumbers(score.openingBases) .concat(finiteNumbers(score.terminalBases)),
      profitCents: score.profitCents,
      outcome: score.outcome,
      reconciled: assertNavBreakdownReconciles(score.terminal) === undefined,
    };
  }),
  zeroAcreTerminal: scoreZeroAcre.ok
    ? { ok: true, finite: finiteNumbers(scoreZeroAcre.value), value: scoreZeroAcre.value }
    : scoreZeroAcre,
  afterRejectedProbesStateHash: snapshot(run).stateHash === initialSnapshot.stateHash,
};

console.log(JSON.stringify(results, null, 2));
