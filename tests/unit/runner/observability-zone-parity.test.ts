/** Noisy observability must perturb nested zone copies with their field's draw. */
import { describe, expect, test } from 'bun:test';
import { loadCatalogBundle } from '../../../src/farmbench/catalog/loader.ts';
import { buildObservation } from '../../../src/farmbench/engine/observe.ts';
import { buildStartingState } from '../../../src/farmbench/engine/scenario.ts';
import { applyObservability } from '../../../src/farmbench/runner/observability.ts';

const catalog = await loadCatalogBundle();

// @lat: [[unit-runner#Runner unit tests#observability nested-view parity]]
describe('noisy observability keeps nested views consistent', () => {
  test('zone soil water and GDD use the same draw as their field', () => {
    const state = buildStartingState(catalog);
    const base = buildObservation(state);
    const field = base.fields[0];
    if (field === undefined) throw new Error('missing field');
    const staged = {
      ...base,
      fields: [
        {
          ...field,
          soilWaterMm: 120,
          gddAccrued: 80,
          zones: [
            { id: 'zone-a', acres: 10, soilWaterMm: 120, gddAccrued: 80 },
          ],
        },
      ],
    };
    const noisy = applyObservability(staged, {
      level: 'noisy',
      seed: 'zone-parity',
    });
    const projected = noisy.fields[0];
    if (projected === undefined) throw new Error('missing projected field');
    const waterRatio = projected.soilWaterMm / 120;
    const gddRatio = projected.gddAccrued / 80;
    // The zone is a copy of the same quantity, so it must carry the same
    // perturbation factor rather than the untouched value.
    expect(projected.zones?.[0]?.soilWaterMm).toBeCloseTo(120 * waterRatio, 2);
    expect(projected.zones?.[0]?.gddAccrued).toBeCloseTo(80 * gddRatio, 2);
  });

  test('herd detail carries the perturbed health and feed values', () => {
    const state = buildStartingState(catalog);
    const base = buildObservation(state);
    const herd = base.herds[0];
    if (herd === undefined) throw new Error('missing herd');
    if (herd.detail === undefined) throw new Error('missing herd detail');
    const staged = {
      ...base,
      herds: [
        {
          ...herd,
          healthPct: 90,
          feedReserveKg: 1000,
          detail: { ...herd.detail, healthPct: 90, feedReserveKg: 1000 },
        },
      ],
    };
    const noisy = applyObservability(staged, {
      level: 'noisy',
      seed: 'herd-parity',
    });
    const projected = noisy.herds[0];
    if (projected === undefined) throw new Error('missing projected herd');
    // `detail` is a pick of the same observation: it must not keep the
    // unperturbed originals.
    expect(projected.detail?.healthPct).toBe(projected.healthPct);
    expect(projected.detail?.feedReserveKg).toBe(projected.feedReserveKg);
  });
});
