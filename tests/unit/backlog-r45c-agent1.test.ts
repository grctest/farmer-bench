/** Round-45c: catalog certification programs published on the sales slices. */
import { describe, expect, test } from 'bun:test';
import { createRun } from '../../src/farmbench/engine/facade.ts';
import { buildSalesObservationSlices } from '../../src/farmbench/engine/observe-views.ts';

// @lat: [[unit#Unit test suite#backlog-r45c-agent1]]
const base = await createRun({ seed: 'r45c-certifications' });

describe('certification available programs projection', () => {
  test('publishes every catalog program, enrolled or not', () => {
    const sales = buildSalesObservationSlices(base.state, false);
    const programs = sales?.credentials?.availablePrograms ?? [];
    expect(programs.length).toBeGreaterThan(0);
    const organic = programs.find((program) => program.id === 'organic');
    expect(organic).toBeDefined();
    expect(organic?.name).toBe('USDA Organic');
    expect(organic?.category).toBe('organic');
    expect(organic?.premiumPct).toBe(18);
    expect(organic?.feeCentsPerAcre).toBe(3000);
    expect(organic?.transitionYears).toBe(3);
    expect(organic?.auditProbabilityPct).toBe(25);
    expect(organic?.eligibleCrops).toContain('corn');
    expect(typeof organic?.reachableThisRun).toBe('boolean');
  });

  test('publishes the transition program with its eligibility', () => {
    const sales = buildSalesObservationSlices(base.state, false);
    const transitional = sales?.credentials?.availablePrograms?.find(
      (program) => program.id === 'organic_transitional',
    );
    expect(transitional).toBeDefined();
    expect(transitional?.transitionYears).toBe(0);
    expect(transitional?.premiumPct).toBe(9);
  });
});
