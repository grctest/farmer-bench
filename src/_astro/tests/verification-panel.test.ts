import { describe, expect, test } from 'bun:test';
import type { EntityRecordView } from '../src/api/types.ts';
import {
  checkKindLabel,
  fieldVerificationView,
  isVerificationRecord,
  prefillForAction,
  verificationRows,
} from '../src/game/verification-panel.ts';
import type { GameActionView } from '../src/game/types.ts';

// @lat: [[unit-dashboard-web#Web dashboard tests#verification-panel]]
function record(
  id: string,
  fields: Record<string, string | number | boolean>,
): EntityRecordView {
  return { kind: 'verificationOutcome', id, fields };
}

function action(overrides: Partial<GameActionView>): GameActionView {
  return {
    id: 'tool:verify_field',
    verb: 'specialist',
    label: 'Verify field',
    description: 'Run a behind-the-machine check',
    toolName: 'verify_field',
    propertyKeys: ['workOrderId', 'checkKind'],
    available: true,
    suggestedValues: {},
    targets: [],
    inputs: [
      {
        key: 'checkKind',
        label: 'Check kind',
        kind: 'select',
        options: [
          { value: 'dig_check', label: 'Dig check' },
          { value: 'bin_probe', label: 'Bin probe' },
        ],
      },
    ],
    ...overrides,
  };
}

describe('verification panel', () => {
  test('projects pass, issue and pending outcomes with source labels', () => {
    const rows = verificationRows([
      record('W1:dig_check:0:10', {
        workOrderId: 'W1',
        checkKind: 'dig_check',
        finding: 'PASS',
        source: 'engine',
        reworkHours: 0,
        day: 10,
        yearIndex: 0,
      }),
      record('W2:loss_check:0:11', {
        workOrderId: 'W2',
        checkKind: 'loss_check',
        finding: 'ISSUE_FOUND',
        source: 'delegation',
        reworkHours: 3,
        reworkComplete: true,
      }),
      record('W3:feed_audit:0:12', {
        workOrderId: 'W3',
        checkKind: 'feed_audit',
      }),
    ]);
    expect(rows.map((row) => row.statusKind)).toEqual([
      'pass',
      'fail',
      'pending',
    ]);
    expect(rows[1]?.statusLabel).toBe('Issue - rework complete');
    expect(rows[1]?.sourceLabel).toBe('Source: delegation review');
    expect(rows[0]?.sourceLabel).toBe('Source: engine check');
    expect(rows[2]?.statusLabel).toBe('Pending - no finding published');
  });

  test('recognises outcomes by persisted fields, not record kind', () => {
    expect(isVerificationRecord(record('x', { finding: 'PASS' }))).toBe(true);
    expect(
      isVerificationRecord({ kind: 'verificationOutcome', id: 'y' }),
    ).toBe(false);
  });

  test('lists check kinds from the verify action schema as plain words', () => {
    const view = fieldVerificationView({
      records: [],
      actions: [action({})],
    });
    expect(view.checkKinds).toEqual([
      { value: 'dig_check', label: 'Dig check' },
      { value: 'bin_probe', label: 'Bin probe' },
    ]);
    expect(checkKindLabel('stand_count')).toBe('Stand count');
  });

  test('marks unpublished data with the tool that reports it', () => {
    const view = fieldVerificationView({ records: [], actions: [] });
    expect(view.checkKinds).toBeUndefined();
    expect(view.notPublished.join(' ')).toContain('verify_field');
    expect(view.notPublished.join(' ')).toContain('get_verification_status');
  });

  test('prefills only declared id arguments from the selected record', () => {
    const verify = action({ propertyKeys: ['work_order_id', 'field_id'] });
    expect(
      prefillForAction(
        verify,
        record('W9:dig_check:0:3', {
          workOrderId: 'W9',
          fieldId: 'F-2',
        }),
      ),
    ).toEqual({ work_order_id: 'W9', field_id: 'F-2' });
    expect(
      prefillForAction(verify, {
        kind: 'contractorBooking',
        id: 'BK-1',
        fields: { fieldId: 'F-2' },
      }),
    ).toEqual({ field_id: 'F-2' });
  });
});
