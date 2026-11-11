/** Equipment, labour, input market, compliance, safety and owner wellbeing integration. */
import { describe, expect, test } from 'bun:test';
import {
  compliancePenaltyCents,
  filingDeadlineMet,
} from '../../../src/farmbench/engine/compliance-system.ts';
import {
  buyMachine,
  sellMachine,
} from '../../../src/farmbench/engine/equipment-acquisition.ts';
import { createRun } from '../../../src/farmbench/engine/facade.ts';
import {
  bulkDiscountCents,
  inputAvailability,
} from '../../../src/farmbench/engine/input-market.ts';
import {
  hireWorker,
  resignationRisk,
  setWorkerSchedule,
} from '../../../src/farmbench/engine/labour-management.ts';
import {
  roadWidthAllowed,
  safetyIncidentRate,
} from '../../../src/farmbench/engine/safety-system.ts';
import {
  slipRate,
  wellbeingScore,
} from '../../../src/farmbench/engine/wellbeing-system.ts';

describe('extended-systems remaining systems', () => {
  test('equipment, labour, input market, compliance, safety, wellbeing', async () => {
    const run = await createRun({ seed: 'extended-remaining' });
    const machine = {
      machineId: 'M-9',
      condition: 80,
      engineHours: 0,
      resaleValueCents: 1000,
    };
    const bought = buyMachine(run.state, machine, 1000);
    expect(bought.machinery.machines).toHaveLength(
      run.state.machinery.machines.length + 1,
    );
    const sold = sellMachine(bought, 'M-9', 900);
    expect(sold.machinery.machines).toHaveLength(
      run.state.machinery.machines.length,
    );

    const worker = {
      id: 'W-9',
      role: 'operator',
      skill: 1,
      hourlyWageCents: 2000,
      shiftHours: 8,
      fatigue: 10,
      payAccruedCents: 0,
      employed: true,
    };
    const hired = hireWorker([], worker);
    expect(hired).toHaveLength(1);
    const scheduled = setWorkerSchedule(hired, 'W-9', 10);
    expect(scheduled[0]?.shiftHours).toBe(10);
    expect(resignationRisk(80, true)).toBeGreaterThan(0.8);

    expect(inputAvailability(10, 4, 0.9)).toBe(4);
    expect(bulkDiscountCents(100, 10, 5, 0.1)).toBe(100);
    expect(compliancePenaltyCents(2, 50, 500)).toBe(100);
    expect(filingDeadlineMet(10, 12)).toBe(true);
    expect(safetyIncidentRate(true, 0.1, 20)).toBe(0.06);
    expect(roadWidthAllowed(2.4, 2.5)).toBe(true);
    expect(wellbeingScore(20, 10, 5)).toBeGreaterThan(80);
    expect(slipRate(40, 20)).toBeGreaterThan(0);
  });
});
