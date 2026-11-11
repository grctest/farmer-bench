/** Plan 14 farming-year checklist audit. */
import { describe, expect, test } from 'bun:test';
import { readFileSync } from 'node:fs';
import {
  auditChecklist,
  parseFarmingYearChecklist,
  toolsForChecklistItem,
} from '../../../scripts/checklist-audit.ts';
import { listTools } from '../../../src/farmbench/tools/registry.ts';

const markdown = readFileSync(
  new URL('../../../plans/14-lifecycle-roadmap.md', import.meta.url),
  'utf8',
);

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
  });
});
