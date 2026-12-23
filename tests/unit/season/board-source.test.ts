/** Board rows carry their source and the server refuses a mixed official/neighbour view. */
import { describe, expect, test } from 'bun:test';
import '../../../src/farmbench/runner/tool-validation.ts';
import type { Leaderboard } from '../../../src/farmbench/runner/results.ts';
import {
  assertSingleBoardSource,
  type BoardView,
  joinBoardViews,
  tagBoardRows,
} from '../../../src/farmbench/season/reports.ts';

// @lat: [[unit-season#Season unit tests#board-source]]
function board(seasonId: string, navs: readonly number[]): Leaderboard {
  return {
    schemaVersion: 1,
    seasonId,
    basis: 'forced',
    entries: navs.map((nav, index) => ({
      rank: index + 1,
      provider: 'mock',
      modelKey: `model-${index}`,
      runCount: 5,
      medianTerminalNavCents: nav,
    })),
  } as unknown as Leaderboard;
}

function official(seasonId = 'season-board'): BoardView {
  return tagBoardRows(board(seasonId, [900, 700]), 'official');
}

function neighbour(seasonId = 'season-board'): BoardView {
  return tagBoardRows(board(seasonId, [800, 600]), 'neighbour');
}

function audit(seasonId = 'season-board'): BoardView {
  return tagBoardRows(board(seasonId, [500, 300]), 'audit');
}

describe('board source tagging', () => {
  test('every row carries the board it was ranked on', () => {
    const rows = official().rows;
    expect(rows).toHaveLength(2);
    expect(rows.every((row) => row.board === 'official')).toBe(true);
    const neighbourRows = neighbour().rows;
    expect(neighbourRows.every((row) => row.board === 'neighbour')).toBe(true);
    expect(neighbourRows.map((row) => row.medianTerminalNavCents)).toEqual([
      800, 600,
    ]);
  });

  test('a single-source board resolves to its source', () => {
    expect(assertSingleBoardSource(official().rows)).toBe('official');
    expect(assertSingleBoardSource(neighbour().rows)).toBe('neighbour');
    expect(assertSingleBoardSource(audit().rows)).toBe('audit');
  });

  test('a mixed official/neighbour view is refused with a reason', () => {
    expect(() =>
      assertSingleBoardSource([...official().rows, ...neighbour().rows]),
    ).toThrow(/MIXED_BOARD_SOURCES: cannot mix neighbour and official/);
    expect(() => joinBoardViews([official(), neighbour()])).toThrow(
      /MIXED_BOARD_SOURCES/,
    );
  });

  test('same-source views join and keep their board tag', () => {
    const joined = joinBoardViews([official(), official()]);
    expect(joined.board).toBe('official');
    expect(joined.rows).toHaveLength(4);
    expect(joined.rows.every((row) => row.board === 'official')).toBe(true);
    expect(joined.basis).toBe('forced');
  });

  test('views from different seasons are refused', () => {
    expect(() =>
      joinBoardViews([official('season-a'), official('season-b')]),
    ).toThrow(/different seasons/);
  });
});
