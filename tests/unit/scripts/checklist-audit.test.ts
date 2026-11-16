/** Plan 14 farming-year checklist audit. */
import { describe, expect, test } from 'bun:test';
import { readFileSync } from 'node:fs';
import { expectTypeOf } from 'expect-type';
import {
  auditChecklist,
  auditChecklistWithMechanics,
  mechanicsForChecklistItem,
  parseFarmingYearChecklist,
  toolsForChecklistItem,
} from '../../../scripts/checklist-audit.ts';
import { listTools } from '../../../src/farmbench/tools/registry.ts';

const markdown = readFileSync(
  new URL('../../../plans/14-lifecycle-roadmap.md', import.meta.url),
  'utf8',
);

// @lat: [[unit-scripts#Script unit tests#Plan 14 farming-year checklist audit]]
describe('Plan 14 farming-year checklist audit', () => {
  test('parses sectioned checklist items and rejects an empty/absent section', () => {
    const items = parseFarmingYearChecklist(markdown);
    expect(items.length).toBeGreaterThan(50);
    expect(items.some((item) => item.section === 'Pre-season / winter')).toBe(
      true,
    );
    expect(items.some((item) => item.text.includes('Review finances'))).toBe(
      true,
    );
    expect(() => parseFarmingYearChecklist('# nothing')).toThrow(
      'checklist section was not found',
    );
  });

  test('every checklist row has a registered tool path', () => {
    const toolNames = listTools().map((tool) => tool.name);
    const items = parseFarmingYearChecklist(markdown);
    const audit = auditChecklist(items, toolNames);
    expect(audit.total).toBe(items.length);
    expect(audit.missing).toEqual([]);
    expect(audit.covered).toBe(audit.total);
  });

  test('unknown intents fail closed instead of silently passing', () => {
    expect(
      toolsForChecklistItem('An unmapped made-up duty', ['manage_livestock']),
    ).toEqual([]);
    expect(mechanicsForChecklistItem('An unmapped made-up duty')).toEqual([]);
  });

  test('every checklist row resolves a tool path and a settling mechanic', () => {
    const toolNames = listTools().map((tool) => tool.name);
    const items = parseFarmingYearChecklist(markdown);
    const audit = auditChecklistWithMechanics(items, toolNames);
    expect(audit.gaps).toEqual([]);
    expect(audit.covered).toBe(audit.total);
    for (const item of items) {
      expect(mechanicsForChecklistItem(item.text).length).toBeGreaterThan(0);
    }
  });
});

// Compile-time type contracts (checked by `tsc --noEmit`; erased at runtime).
expectTypeOf(auditChecklist).not.toBeAny();
expectTypeOf(auditChecklistWithMechanics).not.toBeAny();
expectTypeOf(listTools).not.toBeAny();
expectTypeOf(mechanicsForChecklistItem).not.toBeAny();
expectTypeOf(parseFarmingYearChecklist).not.toBeAny();
expectTypeOf(toolsForChecklistItem).not.toBeAny();
