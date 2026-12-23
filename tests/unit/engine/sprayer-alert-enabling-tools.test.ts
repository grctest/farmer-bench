/** Sprayer hygiene alerts and spray notices name the tool that resolves them. */
import { describe, expect, test } from 'bun:test';
import { loadCatalogBundle } from '../../../src/farmbench/catalog/loader.ts';
import {
  noticeEnablingTool,
  noticeSeverity,
} from '../../../src/farmbench/engine/observe-alerts.ts';
import { buildStartingState } from '../../../src/farmbench/engine/scenario.ts';
import {
  recordSprayResidue,
  registerSprayer,
  sprayerHygieneAlerts,
} from '../../../src/farmbench/engine/sprayer-hygiene.ts';

const catalog = await loadCatalogBundle();

// @lat: [[unit-engine#Engine unit tests#sprayer alert enabling tools]]
describe('sprayer alert enabling tools', () => {
  test('a residue alert names the cleanout action', () => {
    const state = buildStartingState(catalog);
    const registered = registerSprayer(
      state,
      'sprayer_pull_60ft',
      state.clock,
    );
    if (!registered.ok) throw new TypeError('register failed');
    const dirty = recordSprayResidue(
      registered.state,
      'sprayer_pull_60ft',
      'herbicide-broadleaf',
      state.clock,
    );
    const alerts = sprayerHygieneAlerts(dirty);
    expect(alerts.length).toBeGreaterThan(0);
    for (const alert of alerts) {
      expect(alert.enablingTool.length).toBeGreaterThan(0);
    }
    expect(alerts[0]?.enablingTool).toBe('manage_sprayer clean');
    // A clean machine raises nothing.
    expect(sprayerHygieneAlerts(registered.state)).toHaveLength(0);
  });

  test('the four spray notices resolve to a tool and a severity', () => {
    expect(noticeEnablingTool('MACHINE_FIRE')).toBe('repair_machine');
    expect(noticeEnablingTool('SPRAY_DRIFT_COMPLAINT')).toBe(
      'respond_to_complaint',
    );
    expect(noticeEnablingTool('EXPIRED_STOCK_APPLIED')).toBe(
      'manage_storage',
    );
    expect(noticeEnablingTool('REI_OVERRIDE_ILLNESS')).toBe(
      'get_spray_stop_status',
    );
    expect(noticeSeverity('MACHINE_FIRE')).toBe('high');
    expect(noticeSeverity('REI_OVERRIDE_ILLNESS')).toBe('high');
    expect(noticeSeverity('SPRAY_DRIFT_COMPLAINT')).toBe('medium');
    expect(noticeSeverity('EXPIRED_STOCK_APPLIED')).toBe('medium');
    // The observation wrapper fills severity only when the notice lacks one.
    expect(
      noticeEnablingTool({
        id: 'NOTICE-SPRAY_DRIFT_COMPLAINT-1',
        message: 'drift complaint',
        code: 'SPRAY_DRIFT_COMPLAINT',
      }),
    ).toMatchObject({
      enablingTool: 'respond_to_complaint',
      severity: 'medium',
    });
  });
});
