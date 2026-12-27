/** Round-132 agent-2 sweep: compound-campaign storm outlook on the weather view. */
import { describe, expect, test } from 'bun:test';
import { loadCatalogBundle } from '../../src/farmbench/catalog/loader.ts';
import { buildObservation } from '../../src/farmbench/engine/observe.ts';
import { buildStartingState } from '../../src/farmbench/engine/scenario.ts';

const catalog = await loadCatalogBundle();

describe('weather storm outlook projection', () => {
  test('publishes upcoming steps when a disaster campaign is active', () => {
    const base = buildStartingState(catalog);
    const state = {
      ...base,
      clock: { ...base.clock, day: 30 },
      runConfig: {
        ...(base.runConfig ?? {}),
        activeDisasterCampaign: {
          campaignId: 'derecho_recovery',
          startDay: 32,
        },
      },
    };
    const observation = buildObservation(state as never, {});
    const outlook = (
      observation.weather as unknown as {
        stormOutlook?: {
          campaignId: string;
          steps: readonly {
            kind: string;
            daysUntilStart: number;
            active: boolean;
          }[];
        };
      }
    ).stormOutlook;
    expect(outlook?.campaignId).toBe('derecho_recovery');
    expect(outlook?.steps.length).toBeGreaterThan(0);
    expect(outlook?.steps[0]?.daysUntilStart).toBe(2);
    expect(outlook?.steps[0]?.active).toBe(false);
  });

  test('omits the outlook when no campaign is active', () => {
    const base = buildStartingState(catalog);
    const observation = buildObservation(base, {});
    const outlook = (
      observation.weather as unknown as { stormOutlook?: unknown }
    ).stormOutlook;
    expect(outlook).toBeUndefined();
  });
});
