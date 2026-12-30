/**
 * Fixed-seed (seed=1) probe: bulk-tier economics, yard capacity enforcement,
 * pump-vs-yard price spread and tank fill clamping.
 *
 * Run: bun prompt_results/agent-extra-readiness/interaction/fuel-reserve-gating-farmer/probes/probe-05-economy.seed1.ts
 */
import { createRun } from '../../../../../src/farmbench/engine/facade.ts';
import { loadCatalogBundle } from '../../../../../src/farmbench/catalog/loader.ts';
import { createSession, invokeTool } from '../../../../../src/farmbench/runner/dispatcher.ts';

const seed = '1';
const catalog = await loadCatalogBundle();
const base = await createRun({ seed, catalog });

function freshSession() {
  return createSession({ ...base, state: structuredClone(base.state) });
}

const quotes: Record<string, unknown> = {};
for (const litres of [100, 500, 1000, 1001]) {
  const session = freshSession();
  const res = await invokeTool(session, 'refuel', { litres });
  const data = (res.data ?? {}) as Record<string, unknown>;
  quotes[String(litres)] = {
    code: res.code,
    costCents: data['costCents'],
    discountRate: data['discountRate'] ?? null,
    discountCents: data['discountCents'] ?? null,
    effectiveCentsPerL:
      typeof data['costCents'] === 'number' && litres > 0
        ? Math.round((Number(data['costCents']) / litres) * 100) / 100
        : null,
  };
}

// Yard capacity ceiling with 1000 L already on hand
const capSession = freshSession();
const fillToCapacity = await invokeTool(capSession, 'refuel', { litres: 1000 });
const overCapacity = await invokeTool(capSession, 'refuel', { litres: 1 });

// Empty tractor: a 300 L request clamps to the 250 L tank
const clampBase = structuredClone(base.state);
clampBase.machinery = {
  machines: clampBase.machinery.machines.map((m) =>
    m.machineId === 'row_crop_tractor_150' ? { ...m, fuelTankL: 0 } : m,
  ),
};
const clampSession = createSession({ ...base, state: clampBase });
const clamp = await invokeTool(clampSession, 'refuel', {
  machineId: 'row_crop_tractor_150',
  litres: 300,
  source: 'yard',
});

// Pump price for comparison
const pumpBase = structuredClone(base.state);
pumpBase.machinery = {
  machines: pumpBase.machinery.machines.map((m) =>
    m.machineId === 'row_crop_tractor_150' ? { ...m, fuelTankL: 0 } : m,
  ),
};
const pumpSession = createSession({ ...base, state: pumpBase });
const pump = await invokeTool(pumpSession, 'refuel', {
  machineId: 'row_crop_tractor_150',
  litres: 100,
  source: 'pump',
});
const pumpData = (pump.data ?? {}) as Record<string, unknown>;

console.log(
  JSON.stringify(
    {
      seed,
      quotes,
      yardCapacity: {
        fillToCapacityCode: fillToCapacity.code,
        overCapacityCode: overCapacity.code,
        overCapacityData: overCapacity.data,
      },
      tankFillClamp: { code: clamp.code, data: clamp.data },
      pumpCompare: {
        code: pump.code,
        effectiveCentsPerL: pumpData['effectiveCentsPerL'],
        costCents: pumpData['costCents'],
      },
    },
    null,
    2,
  ),
);
