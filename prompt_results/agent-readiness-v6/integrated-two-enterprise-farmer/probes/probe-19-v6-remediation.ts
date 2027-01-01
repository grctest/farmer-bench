/**
 * Fixed-seed remediation probe for the integrated two-enterprise farmer
 * findings (F19-02 forage budget, F19-03 plant auto-bind, F19-04 hive field
 * scoping). Seeds 1, public dispatcher only for the crop seam; engine reads
 * for the two state-owned budgets.
 *
 * Run from the repository root:
 *   bun prompt_results/agent-readiness-v6/integrated-two-enterprise-farmer/probes/probe-19-v6-remediation.ts
 */
import { loadCatalogBundle } from '../../../../src/farmbench/catalog/loader.ts';
import { effectiveHivesForField } from '../../../../src/farmbench/engine/bees.ts';
import { createRun } from '../../../../src/farmbench/engine/facade.ts';
import {
  forageAlerts,
  forageBudgetClosure,
} from '../../../../src/farmbench/engine/forage.ts';
import { storedForageRationKgPerHead } from '../../../../src/farmbench/engine/livestock-nutrition.ts';
import { buildStartingState } from '../../../../src/farmbench/engine/scenario.ts';
import type { FarmState } from '../../../../src/farmbench/engine/state/types.ts';
import {
  createSession,
  invokeTool,
} from '../../../../src/farmbench/runner/dispatcher.ts';

const show = (label: string, value: unknown) =>
  console.log(label, JSON.stringify(value));

// F19-02: ration-state demand clears a pasture/TMR herd and keeps an
// incomplete stored-forage herd's winter shortfall.
const catalog = await loadCatalogBundle();
const base = buildStartingState(catalog);
const herd = base.livestock[0];
if (herd === undefined) throw new TypeError('no opening herd');
const budget: FarmState = {
  ...base,
  livestock: [
    {
      ...herd,
      speciesId: 'beef_cow_calf',
      head: 10,
      feedReserveKg: 0,
      feedLot: { components: ['hay'] },
    },
  ],
  extendedSystems: {
    ...base.extendedSystems,
    forage: {
      fields: [],
      lots: [],
      tests: [],
      budget: {
        targetHeadDays: 30,
        note: 'v6-remediation',
        setYearIndex: base.clock.yearIndex,
        setDay: base.clock.day,
      },
    },
  },
};
const demand = storedForageRationKgPerHead(budget.livestock[0] ?? herd);
show('F19_02_STATE', {
  demand,
  closure: forageBudgetClosure(budget),
  alert: forageAlerts(budget)
    .filter((item) => item.id === 'forage:cover')
    .map((item) => item.message),
});
const pastured: FarmState = {
  ...budget,
  livestock: budget.livestock.map((item) => ({ ...item, paddockId: 'P-001' })),
};
show('F19_02_PASTURE', {
  closure: forageBudgetClosure(pastured),
  alert: forageAlerts(pastured).some((item) => item.id === 'forage:cover'),
});

// F19-04: a colony seamed to F-001 credits F-001 only.
const seamed: FarmState = {
  ...base,
  apiary: [
    {
      colony: {
        id: 'B-001',
        population: 20_000,
        healthPct: 100,
        honeyKg: 0,
        miteLevel: 0,
      },
      valueCents: 0,
      placementFactor: 0.655,
    },
  ],
  apiarySeams: [
    { colonyId: 'B-001', fieldId: 'F-001', siteKind: 'near_bloom' },
  ],
};
show('F19_04', {
  f001: effectiveHivesForField(seamed, 'F-001'),
  f002: effectiveHivesForField(seamed, 'F-002'),
});

// F19-03: the no-argument plant path auto-binds a power unit + planter.
const run = await createRun({ seed: '1' });
const session = createSession({
  ...run,
  state: {
    ...run.state,
    clock: { ...run.state.clock, phase: 'morning', day: 101, ticks: 400 },
    fields: run.state.fields.map((field) => ({
      ...field,
      soil: { ...field.soil, temperatureC: 12 },
      trafficable: true,
    })),
  },
});
const call = (name: string, args: Record<string, unknown> = {}) =>
  invokeTool(session, name, args) as unknown as Promise<
    Record<string, unknown>
  >;
await call('manage_bees', { action: 'establish' });
const colonyId = String(session.run.state.apiary[0]?.colony.id ?? '');
await call('manage_bees', {
  action: 'place',
  colonyId,
  site: 'near_bloom',
  siteKind: 'near_bloom',
  fieldId: 'F-001',
});
await call('order_input', { product: 'seed-canola', quantity: 220 });
await call('advance_one_day');
const plant = await call('plant_field', {
  fieldId: 'F-001',
  cropId: 'canola',
  seed_units: 198,
});
const order = session.run.state.workOrders.find(
  (candidate) => candidate.operation === 'plant',
);
show('F19_03_PLANT', {
  code: plant['code'],
  order:
    order === undefined
      ? null
      : {
          id: order.id,
          status: order.status,
          machineId: order.machineId,
          configuredAttachmentId: order.configuredAttachmentId,
          operatorId: order.operatorId,
        },
});
