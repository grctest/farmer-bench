/**
 * Fixed-seed (seed=1) probe: orient the fuel lens through the public tool surface.
 *
 * Confirms what get_machinery_status, get_inventory and get_observation publish
 * about tank level, capacity, reserve, diesel stock, delivery pricing and whether
 * a burn forecast exists.
 *
 * Run: bun prompt_results/agent-extra-readiness/interaction/fuel-reserve-gating-farmer/probes/probe-01-orientation.seed1.ts
 */
import { createRun } from '../../../../../src/farmbench/engine/facade.ts';
import { loadCatalogBundle } from '../../../../../src/farmbench/catalog/loader.ts';
import { createSession, invokeTool } from '../../../../../src/farmbench/runner/dispatcher.ts';

const seed = '1';
const catalog = await loadCatalogBundle();
const base = await createRun({ seed, catalog });
const session = createSession({ ...base, state: structuredClone(base.state) });

const machinery = await invokeTool(session, 'get_machinery_status', {});
const inventory = await invokeTool(session, 'get_inventory', {});
const observation = await invokeTool(session, 'get_observation', {});

const mData = (machinery.data ?? {}) as Record<string, unknown>;
const machines = (mData['machines'] ?? []) as Record<string, unknown>[];
const obs = (observation.data ?? {}) as Record<string, unknown>;
const v6 = (obs['v6'] ?? {}) as Record<string, unknown>;
const fuel = (v6['fuel'] ?? {}) as Record<string, unknown>;
const invData = (inventory.data ?? {}) as unknown[];

const dieselLots = (Array.isArray(invData) ? invData : [])
  .map((entry) => entry as Record<string, unknown>)
  .filter((lot) => lot['productId'] === 'diesel');

const machineFuel = machines.map((m) => ({
  machineId: m['machineId'],
  fuelTankL: m['fuelTankL'],
  fuelCapacityL: m['fuelCapacityL'],
  fuelReserveL: m['fuelReserveL'],
  usableFuelL: m['usableFuelL'],
  lowFuelReserve: m['lowFuelReserve'],
  inFuelRegime: m['inFuelRegime'],
  winterDiesel: m['winterDiesel'],
  coldStartRiskPct: m['coldStartRiskPct'],
}));

const fuelKeys = Object.keys(fuel).sort();
const burnForecastKeys = fuelKeys.filter((k) =>
  /burn|forecast|next|project/i.test(k),
);

const output = {
  seed,
  clock: base.state.clock,
  machinery: {
    code: machinery.code,
    machineCount: machines.length,
    machineFuel,
  },
  inventory: {
    code: inventory.code,
    dieselLots: dieselLots.map((lot) => ({
      id: lot['id'],
      quantity: lot['quantity'],
      unit: lot['unit'],
      valueCents: lot['valueCents'],
      fuelGrade: lot['fuelGrade'],
      storageStructureId: lot['storageStructureId'],
    })),
  },
  observation: {
    code: observation.code,
    fuelKeys,
    burnForecastKeys,
    yardDieselL: fuel['yardDieselL'],
    yardCapacityL: fuel['yardCapacityL'],
    lowReserveCount: fuel['lowReserveCount'],
    quoteCentsPerL: fuel['quoteCentsPerL'],
    deliveryFeeCentsPerL: fuel['deliveryFeeCentsPerL'],
    elevatorPumpPremiumCentsPerL: fuel['elevatorPumpPremiumCentsPerL'],
    bulkTiers: fuel['bulkTiers'],
    machines: fuel['machines'],
    pendingDeliveries: fuel['pendingDeliveries'],
    enablingTool: fuel['enablingTool'],
    alertsFuel: ((obs['alerts'] ?? []) as Record<string, unknown>[])
      .filter((a) => /FUEL/.test(String(a['code'] ?? '')))
      .map((a) => ({ code: a['code'], enablingTool: a['enablingTool'] })),
  },
};

console.log(JSON.stringify(output, null, 2));
