/** Round-75 agent-2 sweep: frost-guard nightly receipt projection. */
import { describe, expect, test } from 'bun:test';
import { loadCatalogBundle } from '../../src/farmbench/catalog/loader.ts';
import { buildObservation } from '../../src/farmbench/engine/observe.ts';
import { buildStartingState } from '../../src/farmbench/engine/scenario.ts';
import { fieldRisk } from '../../src/_astro/src/game/crop-plan.ts';

const catalog = await loadCatalogBundle();

describe('frost guard night receipt', () => {
  test('publishes the armed frost guard and the crop risk chip', () => {
    const base = buildStartingState(catalog);
    const field = base.fields[0];
    if (field === undefined) throw new Error('missing starter field');
    const state = {
      ...base,
      fields: [
        {
          ...field,
          frostGuardOrdinal:
            base.clock.yearIndex * 365 + base.clock.day - 1,
          frostGuardSurvivalFactor: 0.85,
        },
        ...base.fields.slice(1),
      ],
    };
    const observation = buildObservation(state as never, {});
    const row = observation.fields.find((entry) => entry.id === field.id) as
      | {
          frostGuard?: {
            ordinal: number;
            armed: boolean;
            survivalFactor: number;
            day: number;
          };
        }
      | undefined;
    expect(row?.frostGuard?.armed).toBe(true);
    expect(row?.frostGuard?.survivalFactor).toBe(0.85);
    const chip = fieldRisk(row).find((entry) => entry.id === 'frost-guard');
    expect(chip?.value).toBe('85% survival');
    expect(chip?.tone).toBe('success');
  });
});
