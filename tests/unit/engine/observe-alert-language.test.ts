import { describe, expect, test } from 'bun:test';
import { humanizeAlertMessage } from '../../../src/farmbench/engine/observe-alerts.ts';

// @lat: [[unit-runner#Runner unit tests#observe-alert-language]]
describe('alert message language', () => {
  test('turns the tool action shorthand into player words', () => {
    expect(
      humanizeAlertMessage(
        'H-1: call manage_livestock action:report_disease before night',
      ),
    ).toBe('H-1: call Manage livestock: report disease before night');
    expect(humanizeAlertMessage('call manage_livestock action=depopulate')).toBe(
      'call Manage livestock: depopulate',
    );
    expect(humanizeAlertMessage('plain message')).toBe('plain message');
  });
});
