/** Round-346g agent-2 sweep: the info desk publishes expiring and expired advice read ids. */
import { describe, expect, test } from 'bun:test';
import { loadCatalogBundle } from '../../farmbench/catalog/loader.ts';
import { buildObservation } from '../../farmbench/engine/observe.ts';
import { buildStartingState } from '../../farmbench/engine/scenario.ts';
import type { FarmState } from '../../farmbench/engine/state/types.ts';

const catalog = await loadCatalogBundle();

function stateWithAdviceReads(): FarmState {
  const base = buildStartingState(catalog);
  const day = base.clock.day;
  const yearIndex = base.clock.yearIndex;
  const read = (id: string, expiresDay: number) => ({
    id,
    sourceId: 'extension_bulletin',
    topic: 'frost',
    value: 0,
    errorBand: 2,
    observedAt: { yearIndex, day },
    expiresAt: { yearIndex, day: expiresDay },
  });
  return {
    ...base,
    extendedSystems: {
      ...(base.extendedSystems ?? {}),
      infoNetwork: {
        adviceReads: [read('advice-expiring', day + 1), read('advice-expired', day - 1)],
      },
    },
  } as FarmState;
}

describe('advice read expiry projection', () => {
  test('publishes expiring and expired advice read ids from the engine dates', () => {
    const observation = buildObservation(stateWithAdviceReads());
    const expiry = observation.info?.adviceReadExpiry;
    expect(expiry).toBeDefined();
    expect(expiry?.expiring).toContain('advice-expiring');
    expect(expiry?.expired).toContain('advice-expired');
    expect(expiry?.expired).not.toContain('advice-expiring');
  });

  test('reports empty lists when no advice reads are retained', () => {
    const base = buildStartingState(catalog);
    const observation = buildObservation({
      ...base,
      extendedSystems: {
        ...(base.extendedSystems ?? {}),
        infoNetwork: {},
      },
    } as FarmState);
    const expiry = observation.info?.adviceReadExpiry;
    expect(expiry).toEqual({ expiring: [], expired: [] });
  });
});
