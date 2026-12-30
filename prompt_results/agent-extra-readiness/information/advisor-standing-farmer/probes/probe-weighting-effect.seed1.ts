/**
 * Fixed-seed (seed=1) probe: does a standing band change change anything other
 * than the published weighting string? Compares paid advice observation,
 * get_field_status and a plant_field work order under identical cash with
 * good vs poor standing (debt differs).
 *
 * Run: bun prompt_results/agent-extra-readiness/information/advisor-standing-farmer/probes/probe-weighting-effect.seed1.ts
 */
import { createHash } from 'node:crypto';
import { createRun } from '../../../../../src/farmbench/engine/facade.ts';
import { loadCatalogBundle } from '../../../../../src/farmbench/catalog/loader.ts';
import { createSession, invokeTool } from '../../../../../src/farmbench/runner/dispatcher.ts';
import type { FarmState } from '../../../../../src/farmbench/engine/state/types.ts';

const seed = '1';
const catalog = await loadCatalogBundle();
const base = await createRun({ seed, catalog });

function withStanding(band: 'good' | 'poor'): FarmState {
  const field = base.state.fields[0];
  const seedUnits = 33_500 * (field?.acres ?? 40);
  return {
    ...base.state,
    clock: { ...base.state.clock, day: 120, ticks: (120 - 1) * 4 },
    finance: {
      ...base.state.finance,
      debtCents: band === 'good' ? 0 : 6_000_000,
      operatingLineCents: 5_000_000,
    },
    inventory: [
      ...base.state.inventory,
      {
        id: 'LOT-SEED',
        productId: 'seed-corn',
        quantity: seedUnits * 2,
        unit: 'seeds',
        valueCents: 2_000_000,
      },
    ],
  };
}

const fieldId = base.state.fields[0]?.id ?? 'F1';
const crop = base.state.fields[0]?.crop ?? 'corn';

function hash(value: unknown): string {
  return createHash('sha256').update(JSON.stringify(value ?? null)).digest('hex').slice(0, 16);
}

const output: Record<string, unknown> = { seed, fieldId, crop, bands: {} };
const bands = output.bands as Record<string, unknown>;

for (const band of ['good', 'poor'] as const) {
  const state = withStanding(band);

  const adviceSession = createSession({ ...base, state });
  const advice = await invokeTool(adviceSession, 'get_advice', {
    sourceId: 'crop_consultant',
    topic: 'price',
    crop_id: 'corn',
  });

  const statusSession = createSession({ ...base, state });
  const status = await invokeTool(statusSession, 'get_field_status', { field_ids: [fieldId] });

  const plantSession = createSession({ ...base, state });
  const plant = await invokeTool(plantSession, 'plant_field', {
    fieldId,
    crop,
    seed_units: 33_500 * (base.state.fields[0]?.acres ?? 40),
  });

  bands[band] = {
    adviceCode: advice.code,
    appliedWeighting: advice.code === 'OK' ? (advice.data as Record<string, unknown>).appliedWeighting : null,
    standing: advice.code === 'OK' ? (advice.data as Record<string, unknown>).standing : null,
    observation: advice.code === 'OK' ? (advice.data as Record<string, unknown>).observation : null,
    costCents: advice.code === 'OK' ? (advice.data as Record<string, unknown>).costCents : null,
    standingEffect: advice.code === 'OK' ? (advice.data as Record<string, unknown>).standingEffect : null,
    cashAfterCents: adviceSession.run.state.finance.cashCents,
    observationHash: hash(advice.data ?? null),
    fieldStatusHash: hash(status.data ?? null),
    plantCode: plant.code,
    plantData: plant.data ?? null,
    plantHash: hash(plant.data ?? null),
    plantOrderCount: plantSession.run.state.workOrders.length,
  };
}

console.log(JSON.stringify(output, null, 2));
