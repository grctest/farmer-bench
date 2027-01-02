/** Round-17 theft deterrence breakdown terms. */
import { describe, expect, test } from 'bun:test';
import { loadCatalogBundle } from '../../src/farmbench/catalog/loader.ts';
import {
  installSecurityControl,
  runSecurityPatrol,
  securityStatusView,
  theftDeterrenceBreakdown,
  theftDeterrenceFactor,
} from '../../src/farmbench/engine/farm-security.ts';
import { buildStartingState } from '../../src/farmbench/engine/scenario.ts';

// @lat: [[unit#Unit test suite#backlog-r17-agent1]]
const catalog = await loadCatalogBundle();

describe('round-17 theft deterrence breakdown', () => {
  test('factor terms reconcile with the published multiplier', () => {
    const state = buildStartingState(catalog);
    const installed = installSecurityControl(
      state,
      'yard',
      'lighting',
      state.clock,
    );
    if (!installed.ok) throw new TypeError('install failed');
    const breakdown = theftDeterrenceBreakdown(installed.state);
    expect(breakdown.cameraShare).toBe(1);
    expect(breakdown.controlShare).toBeLessThan(1);
    expect(breakdown.patrolShare).toBe(1);
    expect(breakdown.exposureShare).toBe(1);
    expect(breakdown.factor).toBe(theftDeterrenceFactor(installed.state));
    expect(
      Math.round(
        breakdown.cameraShare *
          breakdown.controlShare *
          breakdown.patrolShare *
          breakdown.exposureShare *
          breakdown.fenceShare *
          1000,
      ) / 1000,
    ).toBe(breakdown.rawFactor);
  });

  test('a fresh patrol is published as its own 0.9 share', () => {
    const state = buildStartingState(catalog);
    const installed = installSecurityControl(
      state,
      'yard',
      'lighting',
      state.clock,
    );
    if (!installed.ok) throw new TypeError('install failed');
    const patrolled = runSecurityPatrol(
      installed.state,
      'yard',
      installed.state.clock,
    );
    if (!patrolled.ok) throw new TypeError('patrol failed');
    const status = securityStatusView(patrolled.state);
    expect(status.theftDeterrenceFactors.patrolShare).toBe(0.9);
    expect(status.theftDeterrenceFactors.factor).toBe(
      status.theftDeterrenceFactor,
    );
  });
});
