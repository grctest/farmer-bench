/** Employment compliance filings, PPE provisioning and power utilities. */
import { describe, expect, test } from 'bun:test';
import { expectTypeOf } from 'expect-type';
import { loadCatalogBundle } from '../../../src/farmbench/catalog/loader.ts';
import { createRun } from '../../../src/farmbench/engine/facade.ts';
import {
  INFRASTRUCTURE_ASSET_KINDS,
  infrastructureDueDay,
} from '../../../src/farmbench/engine/infrastructure-assets.ts';
import {
  buyPPE,
  fileLabourFiling,
  ppeHazardFactor,
} from '../../../src/farmbench/engine/labour-compliance.ts';
import {
  advancePowerNight,
  installGenerator,
  powerAvailable,
  reportGridOutage,
} from '../../../src/farmbench/engine/power-system.ts';
import { buildStartingState } from '../../../src/farmbench/engine/scenario.ts';
import {
  createSession,
  invokeTool,
} from '../../../src/farmbench/runner/dispatcher.ts';

const catalog = await loadCatalogBundle();

// @lat: [[unit-engine#Engine unit tests#labour compliance and power utilities]]
describe('labour compliance and power utilities', () => {
  test('expanded infrastructure kinds have deterministic due days', () => {
    for (const kind of INFRASTRUCTURE_ASSET_KINDS) {
      const due = infrastructureDueDay(kind);
      expect(due).toBeGreaterThan(0);
      expect(due).toBeLessThanOrEqual(365);
    }
    expect(INFRASTRUCTURE_ASSET_KINDS).toContain('fence');
    expect(INFRASTRUCTURE_ASSET_KINDS).toContain('generator');
  });

  test('a generator with automatic transfer carries an outage', () => {
    const base = buildStartingState(catalog);
    const outage = reportGridOutage(base, 3);
    expect(outage.ok).toBe(true);
    if (!outage.ok) throw new TypeError('outage failed');
    expect(powerAvailable(outage.state)).toBe(false);
    const backup = installGenerator(outage.state, 20, 100);
    expect(powerAvailable(backup)).toBe(true);
    const next = advancePowerNight(backup);
    expect(next.extendedSystems?.power?.outageDaysRemaining).toBe(2);
    expect(next.extendedSystems?.power?.generatorFuelL).toBe(99);
    let restored = next;
    for (let index = 0; index < 5; index += 1) {
      restored = advancePowerNight(restored);
    }
    expect(restored.extendedSystems?.power?.gridUp).toBe(true);
  });

  test('employment filings price lateness and PPE lowers hazard', () => {
    const base = buildStartingState(catalog);
    const onTime = fileLabourFiling(base, 'minimum_wage_report', {
      ...base.clock,
      day: 30,
    });
    expect(onTime.ok).toBe(true);
    if (!onTime.ok) throw new TypeError('filing failed');
    expect(onTime.penaltyCents).toBe(0);
    const late = fileLabourFiling(base, 'child_labour_attestation', {
      ...base.clock,
      day: 100,
    });
    expect(late.ok).toBe(true);
    if (!late.ok) throw new TypeError('late filing failed');
    expect(late.penaltyCents).toBeGreaterThan(0);
    const duplicate = fileLabourFiling(
      onTime.state,
      'minimum_wage_report',
      base.clock,
    );
    expect(duplicate.ok).toBe(false);
    expect(ppeHazardFactor(base)).toBe(1);
    const bought = buyPPE(base, 'respirator', 2, base.clock);
    expect(bought.ok).toBe(true);
    if (!bought.ok) throw new TypeError('ppe failed');
    expect(ppeHazardFactor(bought.state)).toBeLessThan(1);
  });

  test('PPE is wired into the worker injury rate', async () => {
    const { safetyIncidentRate } = await import(
      '../../../src/farmbench/engine/safety-system.ts'
    );
    expect(safetyIncidentRate(false, 0.0002, 50)).toBeGreaterThan(
      safetyIncidentRate(false, 0.0002, 50, 0.5),
    );
    expect(safetyIncidentRate(false, 0.0002, 50, 1)).toBe(
      safetyIncidentRate(false, 0.0002, 50),
    );
  });

  test('compliance and power tools are reachable through the dispatcher', async () => {
    const run = await createRun({ seed: 'labour-compliance-tools' });
    const session = createSession(run);
    const filed = await invokeTool(session, 'file_labour_compliance', {
      filingId: 'guest_worker_plan',
    });
    expect(filed.code).toBe('OK');
    const ppe = await invokeTool(session, 'buy_ppe', {
      ppeId: 'gloves',
      quantity: 2,
    });
    expect(ppe.code).toBe('OK');
    const status = await invokeTool(
      session,
      'get_labour_compliance_status',
      {},
    );
    expect(status.code).toBe('OK');
    const outage = await invokeTool(session, 'report_grid_outage', { days: 2 });
    expect(outage.code).toBe('OK');
  });
});

// Compile-time type contracts (checked by `tsc --noEmit`; erased at runtime).
expectTypeOf(fileLabourFiling).not.toBeAny();
expectTypeOf(powerAvailable).not.toBeAny();
