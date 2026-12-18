import { describe, expect, test } from 'bun:test';
import { readdirSync, readFileSync } from 'node:fs';
import { join } from 'node:path';
import {
  actionLabelForTool,
  humanDomain,
  humanToolName,
  toolDisplayName,
  toolLabel,
} from '../src/game/tool-labels.ts';
import type { GameActionView } from '../src/game/types.ts';

// @lat: [[unit-dashboard-web#Web dashboard tests#tool-labels]]
function action(overrides: Partial<GameActionView>): GameActionView {
  return {
    id: 'act',
    verb: 'market',
    label: 'Do a chore',
    description: 'Do the chore.',
    toolName: 'do_chore',
    propertyKeys: [],
    suggestedValues: {},
    available: true,
    targets: [],
    inputs: [],
    ...overrides,
  };
}

/**
 * Every tool name the registry declares. The registry module cannot be loaded
 * in the web test process (its engine graph is cyclic under this runtime), so
 * the declared ids are read from the registry sources themselves.
 */
function registryToolNames(): string[] {
  const root = join(import.meta.dir, '../../../src/farmbench/tools');
  const names = new Set<string>();
  const walk = (dir: string): void => {
    for (const entry of readdirSync(dir, { withFileTypes: true })) {
      const path = join(dir, entry.name);
      if (entry.isDirectory()) {
        walk(path);
        continue;
      }
      if (!entry.name.endsWith('.ts')) continue;
      const text = readFileSync(path, 'utf8');
      for (const match of text.matchAll(/name: '([a-z0-9_]+)'/g)) {
        if (match[1] !== undefined) names.add(match[1]);
      }
    }
  };
  walk(root);
  return [...names].sort();
}

describe('tool labels', () => {
  test('turns read tools into player verbs', () => {
    expect(humanToolName('get_elevator_slots')).toBe('Check elevator slots');
    expect(humanToolName('list_market_prices')).toBe('Check market prices');
    expect(humanToolName('inspect_soil_test')).toBe('Inspect soil test');
  });

  test('keeps unknown tool words but drops underscores', () => {
    expect(humanToolName('submit_turn')).toBe('Submit turn');
  });

  test('curated labels cover the awkward ids', () => {
    expect(toolLabel('get_elevator_slots')).toBe('Check elevator slots');
    expect(toolLabel('husbandry_task')).toBe('Do a husbandry task');
    expect(toolLabel('donate')).toBe('Donate cash or product');
  });

  test('no registry tool name renders raw', () => {
    const names = registryToolNames();
    expect(names.length).toBeGreaterThan(400);
    for (const name of names) {
      const label = toolLabel(name);
      expect(label).not.toBe(name);
      expect(label).not.toContain('_');
      expect(label).not.toMatch(/\s{2,}/);
      expect(label.trim()).toBe(label);
      expect(label.toLowerCase()).not.toBe(name);
      expect(label.length).toBeGreaterThan(0);
    }
  });

  test('prefers the catalog label when the action exists', () => {
    const actions = [
      action({
        id: 'book-delivery',
        label: 'Book a delivery',
        toolName: 'get_elevator_slots',
      }),
    ];
    expect(actionLabelForTool(actions, 'get_elevator_slots')).toBe(
      'Book a delivery',
    );
    expect(toolDisplayName(actions, 'get_elevator_slots')).toBe(
      'Book a delivery',
    );
    expect(toolDisplayName(actions, 'unknown_tool')).toBe('Unknown tool');
    expect(toolDisplayName(actions, undefined)).toBe('Open');
  });

  test('humanises a domain id', () => {
    expect(humanDomain('field_work')).toBe('Field work');
    expect(humanDomain('markets')).toBe('Markets');
  });
});
