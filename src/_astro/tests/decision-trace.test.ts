import { describe, expect, test } from 'bun:test';
import { Window } from 'happy-dom';
import type { ReactElement } from 'react';
import { createElement } from 'react';
import { renderToStaticMarkup } from 'react-dom/server';
import {
  buildRoundTrace,
  DecisionTracePanel,
  humanizeTool,
  roundSummary,
} from '../src/components/game/decision-trace-panel.tsx';
import {
  buildDecisionTrace,
  domainOfTool,
  recentErroredDecisions,
  traceSummary,
} from '../src/game/decision-trace.ts';

// @lat: [[unit-dashboard-web#Web dashboard tests#decision-trace]]
function renderText(element: ReactElement): string {
  const window = new Window();
  window.document.body.innerHTML = renderToStaticMarkup(element);
  return window.document.body.textContent ?? '';
}

describe('decision trace domains', () => {
  test('maps the documented tool families', () => {
    expect(domainOfTool('plant_field')).toBe('crops');
    expect(domainOfTool('harvest_field')).toBe('crops');
    expect(domainOfTool('buy_livestock')).toBe('animals');
    expect(domainOfTool('manage_livestock')).toBe('animals');
    expect(domainOfTool('hire_worker')).toBe('workers');
    expect(domainOfTool('assign_task')).toBe('workers');
    expect(domainOfTool('sell_spot')).toBe('market');
    expect(domainOfTool('settle_elevator')).toBe('market');
    expect(domainOfTool('apply_manure')).toBe('manure');
    expect(domainOfTool('scout_field')).toBe('pest');
    expect(domainOfTool('spray_field')).toBe('pest');
    expect(domainOfTool('irrigate_field')).toBe('water');
    expect(domainOfTool('repair_machine')).toBe('equipment');
    expect(domainOfTool('buy_machine')).toBe('equipment');
  });

  test('falls back to other for unknown or empty names', () => {
    expect(domainOfTool('reflect')).toBe('other');
    expect(domainOfTool('')).toBe('other');
    expect(domainOfTool('  plant_field  ')).toBe('crops');
    expect(domainOfTool('plant_field(field_id=F-001)')).toBe('crops');
  });
});

describe('buildDecisionTrace', () => {
  test('returns no groups for no entries', () => {
    expect(buildDecisionTrace([])).toEqual([]);
  });

  test('counts decisions per domain and per tool', () => {
    const groups = buildDecisionTrace([
      { toolCalls: ['plant_field', 'plant_field'], tick: 10, day: 2 },
      { toolCalls: ['harvest_field'], tick: 12, day: 2 },
      { toolCalls: ['sell_spot'], tick: 20, day: 3 },
    ]);
    expect(groups.map((group) => group.domain)).toEqual(['crops', 'market']);
    const crops = groups[0];
    expect(crops?.decisions).toBe(3);
    expect(crops?.errors).toBe(0);
    expect(crops?.tools).toEqual([
      { name: 'plant_field', count: 2, errors: 0 },
      { name: 'harvest_field', count: 1, errors: 0 },
    ]);
    expect(crops?.firstDay).toBe(2);
    expect(crops?.lastDay).toBe(2);
  });

  test('attributes errors to domains and tools', () => {
    const groups = buildDecisionTrace([
      { toolCalls: ['plant_field'], errorCode: 'VALIDATION_ERROR', day: 1 },
      { toolCalls: ['plant_field'], errorCode: null, day: 4 },
      { toolCalls: ['sell_spot'], errorCode: 'LIMIT_REACHED', day: 2 },
      { toolCalls: [], errorCode: 'HARNESS_ERROR', day: 3 },
    ]);
    const byDomain = Object.fromEntries(
      groups.map((group) => [group.domain, group]),
    );
    expect(byDomain['crops']?.decisions).toBe(2);
    expect(byDomain['crops']?.errors).toBe(1);
    expect(byDomain['crops']?.tools[0]).toEqual({
      name: 'plant_field',
      count: 2,
      errors: 1,
    });
    expect(byDomain['market']?.errors).toBe(1);
    expect(byDomain['other']?.decisions).toBe(0);
    expect(byDomain['other']?.errors).toBe(1);
    expect(byDomain['other']?.tools).toEqual([]);
    expect(byDomain['crops']?.firstDay).toBe(1);
    expect(byDomain['crops']?.lastDay).toBe(4);
  });

  test('sorts by decisions descending then errors', () => {
    const groups = buildDecisionTrace([
      { toolCalls: ['sell_spot'], errorCode: 'X' },
      { toolCalls: ['plant_field'] },
      { toolCalls: ['harvest_field'] },
    ]);
    expect(groups.map((group) => group.domain)).toEqual(['crops', 'market']);
    expect(groups[0]?.decisions).toBe(2);
  });

  test('parses defensively and omits absent values', () => {
    const groups = buildDecisionTrace([
      null,
      'not an entry',
      { toolCalls: 'plant_field', day: 'two' },
      { toolCalls: [42, 'irrigate_field'], day: 5 },
    ]);
    expect(groups).toHaveLength(1);
    const water = groups[0];
    expect(water?.domain).toBe('water');
    expect(water?.decisions).toBe(1);
    expect(water?.firstDay).toBe(5);
    expect(water?.lastDay).toBe(5);
  });
});

describe('traceSummary', () => {
  test('summarises totals and domains', () => {
    const groups = buildDecisionTrace([
      { toolCalls: ['plant_field'], errorCode: 'X' },
      { toolCalls: ['sell_spot', 'buy_machine'] },
    ]);
    expect(traceSummary(groups)).toBe('3 decisions · 1 error · 3 domains');
  });

  test('uses singular labels and handles empty input', () => {
    const groups = buildDecisionTrace([{ toolCalls: ['plant_field'] }]);
    expect(traceSummary(groups)).toBe('1 decision · 0 errors · 1 domain');
    expect(traceSummary([])).toBe('0 decisions · 0 errors · 0 domains');
  });
});

describe('recentErroredDecisions', () => {
  test('returns errored entries newest first, bounded', () => {
    const decisions = recentErroredDecisions(
      [
        { toolCalls: ['plant_field'], errorCode: 'A', tick: 1 },
        { toolCalls: ['sell_spot'], errorCode: null, tick: 2 },
        { toolCalls: ['harvest_field'], errorCode: 'B', tick: 3 },
        { toolCalls: ['repair_machine'], errorCode: 'C', tick: 4 },
      ],
      2,
    );
    expect(decisions).toHaveLength(2);
    expect(decisions[0]?.tool).toBe('repair_machine');
    expect(decisions[1]?.tool).toBe('harvest_field');
    expect(decisions[0]?.domain).toBe('equipment');
    expect(decisions[0]?.errorCode).toBe('C');
  });
});

describe('humanizeTool', () => {
  test('turns snake_case tool names into words', () => {
    expect(humanizeTool('plant_field')).toBe('Plant field');
    expect(humanizeTool('settle_elevator')).toBe('Settle elevator');
    expect(humanizeTool('buy_machine')).toBe('Buy machine');
  });

  test('keeps argument suffixes and handles empty names', () => {
    expect(humanizeTool('plant_field(field_id=F-001)')).toBe(
      'Plant field(field_id=F-001)',
    );
    expect(humanizeTool('(no tool call)')).toBe('(no tool call)');
    expect(humanizeTool('   ')).toBe('Unknown tool');
  });
});

describe('buildRoundTrace', () => {
  test('groups entries by round, phase and tick', () => {
    const rounds = buildRoundTrace([
      { round: 1, phase: 'morning', tick: 10, toolCalls: ['plant_field'] },
      {
        round: 1,
        phase: 'morning',
        tick: 10,
        toolCalls: ['harvest_field'],
        errorCode: null,
      },
      { round: 2, phase: 'evening', tick: 12, toolCalls: ['sell_spot'] },
    ]);
    expect(rounds).toHaveLength(2);
    expect(rounds[0]?.round).toBe(1);
    expect(rounds[0]?.phase).toBe('morning');
    expect(rounds[0]?.tick).toBe(10);
    expect(rounds[0]?.calls.map((call) => call.label)).toEqual([
      'Plant field',
      'Harvest field',
    ]);
    expect(rounds[1]?.round).toBe(2);
    expect(rounds[1]?.calls.map((call) => call.label)).toEqual(['Sell spot']);
  });

  test('marks rejected calls and explains the error code', () => {
    const rounds = buildRoundTrace([
      {
        round: 3,
        phase: 'morning',
        tick: 20,
        toolCalls: ['plant_field'],
        errorCode: 'INSUFFICIENT_FUNDS',
      },
      { round: 4, toolCalls: [], errorCode: 'HARNESS_ERROR' },
      { round: 5, toolCalls: ['sell_spot'], errorCode: 'SOMETHING_NEW' },
    ]);
    expect(rounds[0]?.rejected).toBe(1);
    expect(rounds[0]?.calls[0]?.rejected).toBe(true);
    expect(rounds[0]?.calls[0]?.errorCode).toBe('INSUFFICIENT_FUNDS');
    expect(rounds[0]?.calls[0]?.explanation).toBe('Not enough cash.');
    expect(rounds[1]?.calls[0]?.label).toBe('(no tool call)');
    expect(rounds[1]?.calls[0]?.rejected).toBe(true);
    expect(rounds[1]?.calls[0]?.explanation).toBe(
      'The farm hit an internal error.',
    );
    expect(rounds[2]?.calls[0]?.explanation).toBe('Something new.');
  });

  test('ignores entries with neither calls nor errors', () => {
    expect(buildRoundTrace([{ round: 1 }, null, 'junk'])).toEqual([]);
  });

  test('carries the state-delta readings onto the first call of the round', () => {
    const rounds = buildRoundTrace([
      {
        round: 6,
        toolCalls: ['sell_spot', 'end_phase'],
        deltas: [
          { key: 'cash', label: 'Cash', before: 100_000, after: 90_000, delta: -10_000, unit: 'USD' },
          { key: 'inventoryLots', label: 'Inventory lots', before: 2, after: 1, delta: -1, unit: 'lots' },
        ],
      },
    ]);
    expect(rounds[0]?.calls[0]?.deltas?.map((delta) => delta.label)).toEqual([
      'Cash',
      'Inventory lots',
    ]);
    expect(rounds[0]?.calls[1]?.deltas).toBeUndefined();
  });
});

describe('roundSummary', () => {
  test('counts calls and rejected calls', () => {
    const rounds = buildRoundTrace([
      {
        round: 1,
        toolCalls: ['plant_field', 'sell_spot'],
        errorCode: 'VALIDATION_ERROR',
      },
    ]);
    expect(rounds[0] === undefined ? '' : roundSummary(rounds[0])).toBe(
      '2 calls · 2 rejected',
    );
  });

  test('uses the singular call label', () => {
    const rounds = buildRoundTrace([{ round: 1, toolCalls: ['plant_field'] }]);
    expect(rounds[0] === undefined ? '' : roundSummary(rounds[0])).toBe(
      '1 call · 0 rejected',
    );
  });
});

describe('DecisionTracePanel', () => {
  test('shows an empty state when there is nothing to trace', () => {
    const text = renderText(createElement(DecisionTracePanel, { entries: [] }));
    expect(text).toContain('No transcript entries yet');
    expect(text).toContain('no decisions to trace');
  });

  test('renders the state-delta readings a call moved', () => {
    const text = renderText(
      createElement(DecisionTracePanel, {
        entries: [
          {
            round: 1,
            phase: 'morning',
            tick: 10,
            toolCalls: ['sell_spot'],
            errorCode: null,
            deltas: [
              {
                key: 'cash',
                label: 'Cash',
                before: 100_000,
                after: 90_000,
                delta: -10_000,
                unit: 'USD',
              },
            ],
          },
        ],
      }),
    );
    expect(text).toContain('Cash $1,000.00 → $900.00 (-$100.00)');
  });

  test('renders round headers, humanized calls, rejections and summaries', () => {
    const text = renderText(
      createElement(DecisionTracePanel, {
        entries: [
          {
            round: 1,
            phase: 'morning',
            tick: 10,
            toolCalls: ['plant_field'],
            errorCode: 'INSUFFICIENT_FUNDS',
          },
          {
            round: 2,
            phase: 'evening',
            tick: 12,
            toolCalls: ['sell_spot'],
            errorCode: null,
          },
        ],
      }),
    );
    expect(text).toContain('Round 1');
    expect(text).toContain('morning');
    expect(text).toContain('t10');
    expect(text).toContain('Plant field');
    expect(text).toContain('rejected');
    expect(text).toContain('Not enough cash.');
    expect(text).toContain('1 call · 1 rejected');
    expect(text).toContain('Round 2');
    expect(text).toContain('Sell spot');
    expect(text).toContain('1 call · 0 rejected');
  });
});

describe('pasture trace domains', () => {
  test('groups every grazing verb under animals', () => {
    for (const tool of [
      'rotate_pasture',
      'graze_paddock',
      'check_rotation',
      'establish_paddock',
      'fence_check',
      'heat_paddock_water',
      'assign_pasture',
      'manage_pasture',
    ]) {
      expect(domainOfTool(tool)).toBe('animals');
    }
  });

  test('reads one rotation as a single animals story', () => {
    const groups = buildDecisionTrace([
      {
        toolCalls: ['check_rotation', 'rotate_pasture', 'graze_paddock'],
        day: 4,
      },
    ]);
    expect(groups).toHaveLength(1);
    expect(groups[0]?.domain).toBe('animals');
    expect(groups[0]?.decisions).toBe(3);
    expect(groups[0]?.tools.map((tool) => tool.name)).toEqual([
      'check_rotation',
      'graze_paddock',
      'rotate_pasture',
    ]);
  });
});
