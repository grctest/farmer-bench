import { describe, expect, test } from 'bun:test';
import {
  calibrationBoard,
  shopPartsBoard,
  workshopJobsBoard,
} from '../src/game/machine-dossier.ts';
import { machineChoices, machinePlan } from '../src/game/machine-plan.ts';

// @lat: [[unit-dashboard-web#Web dashboard tests#machine-dossier-r4]]
describe('machine dossier round-4 projections', () => {
  test('lists every known calibration routine before a machine is stamped', () => {
    const rows = calibrationBoard(
      {
        calibration: [],
        calibrationKinds: [
          { kind: 'planter', intervalDays: 365 },
          { kind: 'sprayer', intervalDays: 180 },
        ],
      },
      100,
    );
    expect(rows.map((row) => row.kind)).toEqual(['planter', 'sprayer']);
    expect(rows.find((row) => row.kind === 'sprayer')).toMatchObject({
      intervalDays: 180,
    });
    expect(rows[0]?.lastDayOrdinal).toBeUndefined();
    expect(rows[0]?.consequence).toBeDefined();
  });

  test('reads shop parts and workshop jobs from the machine view', () => {
    const machine = {
      machineId: 'M-1',
      parts: [
        {
          partId: 'bearing',
          label: 'Bearing',
          quantity: 2,
          onHand: 2,
          inbound: 0,
        },
        {
          partId: 'shear_pin',
          label: 'Shear pin',
          quantity: 3,
          onHand: 0,
          inbound: 3,
          arrivesDay: 4,
        },
      ],
      workshopJobs: [
        {
          jobId: 'JOB-1',
          kind: 'repair',
          complete: false,
          quoteCents: 12_345,
          labourHours: 4,
          conditionGain: 20,
          readyDay: 5,
          readyYearIndex: 0,
        },
      ],
    };
    expect(shopPartsBoard(machine)).toHaveLength(2);
    expect(shopPartsBoard(machine)[1]).toMatchObject({
      partId: 'shear_pin',
      inbound: 3,
      arrivesDay: 4,
    });
    expect(workshopJobsBoard(machine)[0]).toMatchObject({
      jobId: 'JOB-1',
      quoteCents: 12_345,
      conditionGain: 20,
      readyDay: 5,
    });
  });

  test('machine care plan previews cold risk and an open workshop job', () => {
    const choices = machineChoices([
      {
        machineId: 'M-1',
        name: 'Tractor',
        condition: 55,
        hoursUntilService: 30,
        serviceDue: true,
        coldStartRiskPct: 40,
        workshopJobs: [
          {
            jobId: 'JOB-1',
            kind: 'repair',
            complete: false,
            quoteCents: 12_345,
            conditionGain: 20,
            readyDay: 5,
          },
        ],
      },
    ]);
    const plan = machinePlan(choices[0], undefined);
    const labels = plan.lines.map((line) => line.label);
    expect(labels).toContain('Next service');
    expect(labels).toContain('Cold-start risk');
    expect(labels).toContain('Open workshop job');
    expect(plan.warnings.join(' ')).toContain('Cold-start risk');
  });
});
