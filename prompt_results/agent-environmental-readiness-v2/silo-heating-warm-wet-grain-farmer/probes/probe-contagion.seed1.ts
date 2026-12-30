/**
 * Fixed-seed probe for the silo-heating warm-wet-grain lens (prompt 66).
 * Co-storage contagion path (`applyStorageCombustionNight`): does it read the
 * lot's recorded grain temperature, and does the contagion write a valid lot
 * state? The production Night call lives in the scheduler's `runNightAutomations`.
 *
 * Run: bun prompt_results/agent-environmental-readiness-v2/silo-heating-warm-wet-grain-farmer/probes/probe-contagion.seed1.ts
 */
import { createRun } from '../../../../src/farmbench/engine/facade.ts';
import { loadCatalogBundle } from '../../../../src/farmbench/catalog/loader.ts';
import { createStandardSystems } from '../../../../src/farmbench/engine/systems.ts';
import { runTick } from '../../../../src/farmbench/engine/tick.ts';
import { applyStorageCombustionNight } from '../../../../src/farmbench/engine/infrastructure-assets.ts';
import { assertStateInvariants } from '../../../../src/farmbench/engine/state/invariants.ts';
import { siloHeatingRisk } from '../../../../src/farmbench/engine/storage-logistics.ts';
import type { FarmState } from '../../../../src/farmbench/engine/state/types.ts';

const seed = '1';
const catalog = await loadCatalogBundle();
const run = await createRun({ seed });
const systems = createStandardSystems({ grainHandling: catalog.grainHandling });

function lot(
  id: string,
  overrides: Record<string, unknown>,
): FarmState['inventory'][number] {
  return {
    id,
    productId: 'corn',
    quantity: 1000,
    unit: 'bu',
    valueCents: 500_000,
    moisturePct: 14,
    grade: 'US No. 1',
    storageStructureId: 'BIN-CO',
    storageQuality: {
      cropId: 'corn',
      handlingClass: 'grain',
      moisturePct: 14,
      storedYearIndex: 0,
      storedDay: 1,
      storageLossPct: 0,
    },
    ...overrides,
  } as FarmState['inventory'][number];
}

const baseState: FarmState = {
  ...run.state,
  clock: { ...run.state.clock, day: 1, phase: 'night', ticks: 3 },
  structures: [
    ...run.state.structures,
    {
      id: 'BIN-CO',
      name: 'Co-storage probe bin',
      capacity: 20_000,
      capacityUnit: 'bu',
      condition: 95,
      resaleValueCents: 50_000,
    },
  ],
  inventory: [
    // Cold recorded grain: 22% and 30 wet hours, but 10 C is below the 20 C
    // grain gate, so at its own temperature it must NOT be a heating lot.
    lot('LOT-COLD-WET', {
      moisturePct: 22,
      grainTemperatureC: 10,
      wetHoldingHours: 30,
      wetHoldingLimitHours: 72,
      storageQuality: {
        cropId: 'corn',
        handlingClass: 'grain',
        moisturePct: 22,
        storedYearIndex: 0,
        storedDay: 1,
        storageLossPct: 0,
      },
    }),
    // Dry neighbour with a recorded 15 C.
    lot('LOT-DRY-NEIGHBOUR', {
      moisturePct: 14,
      grainTemperatureC: 15,
    }),
  ],
};

const atOwnTemperature = siloHeatingRisk(22, 10, 30, false);
const combustion = applyStorageCombustionNight(baseState, baseState.clock, seed);

let invariantError: string | null = null;
try {
  assertStateInvariants(combustion);
} catch (error) {
  invariantError = (error as Error).message;
}

function rows(s: FarmState) {
  return (s.inventory as any[]).map((l) => ({
    id: l.id,
    moisturePct: l.moisturePct,
    grainTemperatureC: l.grainTemperatureC ?? null,
    wetHoldingHours: l.wetHoldingHours ?? null,
    wetHoldingLimitHours: l.wetHoldingLimitHours ?? null,
  }));
}

let tickError: string | null = null;
let tickRows: unknown = null;
let tickNotices: unknown = null;
try {
  const afterTick = runTick(baseState, systems, { seed }, undefined, {
    validate: false,
  });
  tickRows = rows(afterTick);
  tickNotices = (afterTick.notices as any[])
    .filter((n) => String(n.code ?? '').includes('CONTAGION'))
    .map((n) => ({ code: n.code, message: n.message }));
} catch (error) {
  tickError = `${(error as Error).name}: ${(error as Error).message}`;
}

const out = {
  seed,
  coldLotHeatingAtOwnTemperature10C: atOwnTemperature,
  afterApplyStorageCombustionNight: rows(combustion),
  contagionNotices: (combustion.notices as any[])
    .filter((n) => String(n.code ?? '').includes('CONTAGION'))
    .map((n) => ({ code: n.code, message: n.message })),
  invariantErrorAfterCombustion: invariantError,
  standardTick: { error: tickError, rows: tickRows, notices: tickNotices },
};
console.log(JSON.stringify(out, null, 2));
