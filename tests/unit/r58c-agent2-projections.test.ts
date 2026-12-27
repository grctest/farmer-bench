/** Round-58c agent-2 sweep: herd-care days-until-due projection. */
import { describe, expect, test } from 'bun:test';
import { loadCatalogBundle } from '../../src/farmbench/catalog/loader.ts';
import { buildObservation } from '../../src/farmbench/engine/observe.ts';
import { buildStartingState } from '../../src/farmbench/engine/scenario.ts';
import { herdCareRows } from '../../src/_astro/src/game/herd-plan.ts';

const catalog = await loadCatalogBundle();

describe('herd care countdown', () => {
  test('publishes daysUntilDue and the herd care row parses it', () => {
    const base = buildStartingState(catalog);
    const herd = base.livestock[0];
    if (herd === undefined) throw new Error('missing starter herd');
    const state = {
      ...base,
      clock: { ...base.clock, yearIndex: 0, day: 10, phase: 'morning' as const },
      livestock: [
        {
          ...herd,
          care: {
            lastFedYearIndex: 0,
            lastFedDay: 2,
            lastWaterCheckYearIndex: 0,
            lastWaterCheckDay: 9,
            lastBeddingYearIndex: 0,
            lastBeddingDay: 9,
            lastInspectionYearIndex: 0,
            lastInspectionDay: 9,
            recentTasks: [],
          },
        },
        ...base.livestock.slice(1),
      ],
    };
    const observation = buildObservation(state as never, {});
    const herdCare = (
      observation as {
        readiness?: {
          herdCare?: readonly {
            herdId: string;
            daysUntilDue?: number;
            dueDay?: number;
          }[];
        };
      }
    ).readiness?.herdCare;
    const row = herdCare?.find((entry) => entry.herdId === herd.id);
    expect(row?.dueDay).toBeDefined();
    expect(row?.daysUntilDue).toBeLessThan(0);
    const parsed = herdCareRows({ herdCare });
    const parsedRow = parsed.find((entry) => entry.herdId === herd.id);
    expect(parsedRow?.daysUntilDue).toBe(row?.daysUntilDue);
  });
});
