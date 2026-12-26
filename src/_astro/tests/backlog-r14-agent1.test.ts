/** Round-14 grid chunk spans and contractor quote honesty. */
import { describe, expect, test } from 'bun:test';
import { contractorWeekChoices } from '../src/game/contractor-plan.ts';
import { gridChunkSpan } from '../src/components/game/grid-telemetry.tsx';

// @lat: [[unit-dashboard-web#Web dashboard tests#backlog-r14-agent1]]
describe('round-14 grid chunk spans', () => {
  test('maps chunk ids to cell spans from the published geometry', () => {
    const geometry = { widthCells: 100, heightCells: 70, chunkCells: 64 };
    expect(gridChunkSpan(geometry, 0)).toEqual({
      chunkId: 0,
      startRow: 0,
      startCol: 0,
      rows: 64,
      cols: 64,
      cells: 4096,
    });
    expect(gridChunkSpan(geometry, 1)).toEqual({
      chunkId: 1,
      startRow: 0,
      startCol: 64,
      rows: 64,
      cols: 36,
      cells: 2304,
    });
    expect(gridChunkSpan(geometry, 2)).toEqual({
      chunkId: 2,
      startRow: 64,
      startCol: 0,
      rows: 6,
      cols: 64,
      cells: 384,
    });
    expect(gridChunkSpan({}, 0)).toBeUndefined();
  });
});

describe('round-14 contractor quote honesty', () => {
  test('keeps unpublished capacity and rate absent instead of zero', () => {
    const quote = {
      firstWeek: 2,
      weeks: [
        { weekIndex: 1, notPublished: ['remainingCapacityPct', 'quotedRateCents'] },
        { weekIndex: 2, remainingCapacityPct: 80, quotedRateCents: 4_500 },
      ],
      nextAction: 'hire_contractor',
    };
    const weeks = contractorWeekChoices(quote, 1);
    expect(weeks[0]?.remainingCapacityPct).toBeUndefined();
    expect(weeks[0]?.rateCentsPerAcre).toBeUndefined();
    expect(weeks[1]?.remainingCapacityPct).toBe(80);
    expect(weeks[1]?.rateCentsPerAcre).toBe(4_500);
  });
});
