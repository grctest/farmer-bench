/** Round-11 engine option catalog publication for entity pickers. */
import { describe, expect, test } from 'bun:test';
import { loadCatalogBundle } from '../../src/farmbench/catalog/loader.ts';
import { createRun } from '../../src/farmbench/engine/facade.ts';
import { buildObservation } from '../../src/farmbench/engine/observe.ts';

// @lat: [[unit#Unit test suite#backlog-r11-agent1]]
const base = await createRun({ seed: 'r11-agent1' });
const catalog = await loadCatalogBundle();

describe('round-11 entity option catalogs', () => {
  test('observation publishes sensor, offering, parcel and channel catalogs', () => {
    const obs = buildObservation(base.state, { catalog });
    expect(obs.catalogues?.sensors?.map((row) => row.id)).toContain(
      'rain_gauge',
    );
    expect(obs.catalogues?.agritourismOfferings?.map((row) => row.id)).toContain(
      'u_pick',
    );
    expect(obs.catalogues?.parcels?.length).toBeGreaterThan(0);
    expect(obs.catalogues?.channels?.map((row) => row.id)).toContain(
      'florist_direct',
    );
    expect(
      (obs.herds[0] as { premisesId?: string } | undefined)?.premisesId,
    ).toBeDefined();
  });

  test('observation publishes energy-site field ids for refusal reasons', () => {
    const fieldId = base.state.fields[0]?.id ?? 'F-001';
    const state = {
      ...base.state,
      extendedSystems: {
        ...(base.state.extendedSystems ?? {}),
        diversified: {
          events: [],
          energySites: [{ fieldId }],
          digesters: [],
        },
      },
    };
    const obs = buildObservation(state as unknown as typeof base.state, {
      catalog,
    });
    expect(obs.diversified?.energySiteFieldIds).toContain(fieldId);
  });
});
