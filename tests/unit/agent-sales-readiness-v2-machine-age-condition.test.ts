/** Sales-readiness v2 (report 50): machine age/condition valuation and repair NAV. */
import { describe, expect, test } from 'bun:test';
import { createRun } from '../../src/farmbench/engine/facade.ts';
import {
  machineAgeYears,
  machineAgeYearsAt,
  machineSaleQuoteCents,
  realisticResaleValueCents,
  resaleValueAtCondition,
  USED_MACHINE_SALE_HAIRCUT_PCT,
} from '../../src/farmbench/engine/machinery.ts';
import { computeNav } from '../../src/farmbench/engine/scoring.ts';
import { appraisalResaleCents } from '../../src/farmbench/engine/transaction-friction.ts';
import {
  createSession,
  invokeTool,
} from '../../src/farmbench/runner/dispatcher.ts';

/** New fixed-seed dispatcher session. */
async function newSession(seed: string) {
  return createSession(await createRun({ seed }));
}

describe('machine age/condition orientation and valuation', () => {
  test('a dealer repair is NAV-neutral: the charge equals the recorded uplift', async () => {
    const session = await newSession('machine-age-repair-nav');
    const before = computeNav(session.run.state);
    const repaired = await invokeTool(session, 'repair_machine', {
      machineId: 'utility_tractor_75',
      conditionGain: 20,
      vendor: 'dealer',
    });
    expect(repaired.code).toBe('OK');
    const data = repaired.data as {
      readonly costCents: number;
      readonly valueGainCents: number;
      readonly netNavCents: number;
    };
    expect(data.valueGainCents).toBeGreaterThan(0);
    expect(data.costCents).toBe(data.valueGainCents);
    expect(data.netNavCents).toBe(0);
    const after = computeNav(session.run.state);
    expect(after.total).toBe(before.total);
    expect(after.machinery).toBe(before.machinery + data.valueGainCents);
  });

  test('a yard repair spends parts and discounted labour, never minting NAV', async () => {
    const session = await newSession('machine-age-repair-yard-nav');
    const before = computeNav(session.run.state);
    const repaired = await invokeTool(session, 'repair_machine', {
      machineId: 'utility_tractor_75',
      conditionGain: 20,
      vendor: 'yard',
    });
    expect(repaired.code).toBe('OK');
    const data = repaired.data as {
      readonly costCents: number;
      readonly valueGainCents: number;
      readonly netNavCents: number;
      readonly partsCostCents: number;
    };
    expect(data.partsCostCents).toBeGreaterThan(0);
    expect(data.costCents).toBeLessThan(data.valueGainCents);
    expect(data.netNavCents).toBeLessThanOrEqual(0);
    const after = computeNav(session.run.state);
    expect(after.total - before.total).toBe(data.netNavCents);
  });

  test('observation machine rows expose condition, hours, full value, age and quote', async () => {
    const session = await newSession('machine-age-observation');
    const observed = await invokeTool(session, 'get_observation', {});
    expect(observed.code).toBe('OK');
    const rows = (
      observed.data as {
        readonly sales?: {
          readonly assetSales?: {
            readonly machines?: readonly Record<string, unknown>[];
          };
        };
      }
    ).sales?.assetSales?.machines;
    if (rows === undefined || rows.length === 0) {
      throw new Error('missing observation machine rows');
    }
    const machine = session.run.state.machinery.machines.find(
      (candidate) => candidate.machineId === rows[0]?.['machineId'],
    );
    if (machine === undefined) throw new Error('missing machine');
    const row = rows[0];
    if (row === undefined) throw new Error('missing row');
    expect(row['condition']).toBe(machine.condition);
    expect(row['engineHours']).toBe(machine.engineHours ?? 0);
    expect(typeof row['fullConditionValueCents']).toBe('number');
    expect(row['estimatedAgeYears']).toBe(
      machineAgeYearsAt(machine, session.run.state.clock),
    );
    expect(row['saleQuoteCents']).toBe(row['quoteCents']);
    expect(row['saleQuoteCents']).toBe(
      machineSaleQuoteCents(machine, session.run.state.clock),
    );
    expect(JSON.stringify(observed.data)).toContain('engineHours');
  });

  test('opening fleet and purchased machines carry acquisition stamps', async () => {
    const session = await newSession('machine-age-stamps');
    for (const machine of session.run.state.machinery.machines) {
      expect(machine.acquisitionYearIndex).toBeDefined();
      expect(machine.acquisitionDay).toBeDefined();
    }
    const bought = await invokeTool(session, 'buy_machine', {
      equipmentId: 'subsoiler',
    });
    expect(bought.code).toBe('OK');
    const boughtId = (bought.data as { machineId: string }).machineId;
    const boughtMachine = session.run.state.machinery.machines.find(
      (candidate) => candidate.machineId === boughtId,
    );
    if (boughtMachine === undefined) throw new Error('missing bought machine');
    expect(boughtMachine.acquisitionYearIndex).toBe(
      session.run.state.clock.yearIndex,
    );
    expect(boughtMachine.acquisitionDay).toBe(session.run.state.clock.day);
  });

  test('a stamped machine prices calendar age, not the engine-hours proxy', async () => {
    const session = await newSession('machine-age-stamped-quote');
    const base = session.run.state.machinery.machines[0];
    if (base === undefined) throw new Error('missing opening machine');
    const clock = session.run.state.clock;
    const stamped = {
      ...base,
      condition: 55,
      engineHours: 5800,
      acquisitionYearIndex: clock.yearIndex,
      acquisitionDay: clock.day,
    };
    const unstamped = {
      ...stamped,
      acquisitionYearIndex: undefined,
      acquisitionDay: undefined,
    };
    const expected = appraisalResaleCents({
      appraisalCents: resaleValueAtCondition(stamped, 55),
      engineHours: 5800,
      ageYears: 0,
      haircutPct: USED_MACHINE_SALE_HAIRCUT_PCT,
    });
    expect(machineAgeYearsAt(stamped, clock)).toBe(0);
    expect(machineSaleQuoteCents(stamped, clock)).toBe(expected);
    // An unstamped machine takes a neutral appraisal age: engine hours already
    // carry the wear penalty, so they must not be read a second time as age.
    // Its quote therefore matches a machine acquired today (age 0).
    expect(machineAgeYearsAt(unstamped, clock)).toBe(machineAgeYears(5800));
    expect(machineSaleQuoteCents(unstamped, clock)).toBe(
      realisticResaleValueCents(unstamped, 55, clock),
    );
    expect(machineSaleQuoteCents(unstamped, clock)).toBe(
      machineSaleQuoteCents(stamped, clock),
    );
  });

  test('get_machinery_status quote and observation quote agree on the clock', async () => {
    const session = await newSession('machine-age-status-clock');
    const clock = session.run.state.clock;
    const status = await invokeTool(session, 'get_machinery_status', {});
    expect(status.code).toBe('OK');
    const machines = (
      status.data as {
        readonly machines: readonly {
          readonly machineId: string;
          readonly saleQuoteCents: number;
        }[];
      }
    ).machines;
    const observed = await invokeTool(session, 'get_observation', {});
    const rows = (
      observed.data as {
        readonly sales?: {
          readonly assetSales?: {
            readonly machines?: readonly {
              readonly machineId: string;
              readonly saleQuoteCents: number;
            }[];
          };
        };
      }
    ).sales?.assetSales?.machines;
    if (rows === undefined) throw new Error('missing observation rows');
    for (const row of rows) {
      const statusRow = machines.find(
        (candidate) => candidate.machineId === row.machineId,
      );
      if (statusRow === undefined) throw new Error('missing status row');
      expect(statusRow.saleQuoteCents).toBe(row.saleQuoteCents);
      const machine = session.run.state.machinery.machines.find(
        (candidate) => candidate.machineId === row.machineId,
      );
      if (machine === undefined) throw new Error('missing machine');
      expect(statusRow.saleQuoteCents).toBe(
        machineSaleQuoteCents(machine, clock),
      );
    }
  });
});
