/** Every scanned tool refusal is actionable: it names a registered tool or is allowlisted. */
import { describe, expect, test } from 'bun:test';
import { resolve } from 'node:path';
import {
  ALLOWLISTED_REFUSAL_CODES,
  allowlistReasonFor,
  evaluateEnablingToolScan,
  loadEnablingToolBaseline,
  scanEnablingToolRefusals,
} from '../../../scripts/check-enabling-tools.ts';
import { findTool } from '../../../src/farmbench/tools/registry.ts';

const ROOT = resolve(import.meta.dir, '../../..');
const scan = scanEnablingToolRefusals(ROOT);
const baseline = loadEnablingToolBaseline();

// @lat: [[unit-tools#Tool unit tests#enabling-tool coverage]]
describe('enabling-tool coverage', () => {
  test('scans the tool handler source', () => {
    expect(scan.filesScanned).toBeGreaterThan(100);
    expect(scan.refusals).toBeGreaterThan(1000);
    expect(scan.hinted).toBeGreaterThan(0);
  });

  test('every refusal names a tool, is allowlisted, or is baselined', () => {
    const evaluation = evaluateEnablingToolScan(scan, baseline);
    expect(evaluation.newRefusals).toEqual([]);
  });

  test('every literal enabling-tool hint resolves in the registry', () => {
    expect(scan.invalidHints).toEqual([]);
  });

  test('allowlisted refusal codes document why no tool applies', () => {
    expect(ALLOWLISTED_REFUSAL_CODES.length).toBeGreaterThan(0);
    for (const entry of ALLOWLISTED_REFUSAL_CODES) {
      expect(entry.reason.length).toBeGreaterThan(0);
    }
    for (const code of [
      'HARNESS_ERROR',
      'VALIDATION_ERROR',
      'UNKNOWN_ID',
      'BATCH_TOO_LARGE',
      'PHASE_NOT_ALLOWED',
      'LIMIT_REACHED',
    ]) {
      expect(allowlistReasonFor(code)).toBeDefined();
    }
    expect(allowlistReasonFor('INSUFFICIENT_FUNDS')).toBeUndefined();
  });

  test('a new refusal beyond the baseline fails the ratchet', () => {
    const grown = {
      ...scan,
      flagged: [
        ...scan.flagged,
        {
          file: 'src/farmbench/tools/zz-fictional.ts',
          line: 1,
          codes: ['INSUFFICIENT_FUNDS'] as const,
        },
      ],
    };
    const evaluation = evaluateEnablingToolScan(grown, baseline);
    expect(evaluation.newRefusals).toHaveLength(1);
  });

  test('the tools named by fixed refusals are registered', () => {
    expect(findTool('borrow_operating_line')).toBeDefined();
    expect(findTool('manage_water_ops')).toBeDefined();
    expect(findTool('terminate_lease')).toBeDefined();
  });
});
