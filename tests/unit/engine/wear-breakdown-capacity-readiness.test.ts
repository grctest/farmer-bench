/** Wear → breakdown → capacity → repair/lay-up readiness regressions. */
import { describe, expect, test } from 'bun:test';
import { createRun } from '../../../src/farmbench/engine/facade.ts';
import { createMachinerySystem } from '../../../src/farmbench/engine/machinery-system.ts';
import { projectAssetWatch } from '../../../src/farmbench/engine/observe-views.ts';
import {
  createSession,
  invokeTool,
} from '../../../src/farmbench/runner/dispatcher.ts';
import { lensArmState } from '../../../src/farmbench/runner/lifecycle-drivers-environmental.ts';

function breakdownRepairDebits(state: {
  ledger: {
    postings: readonly {
      memo: string;
      entries: readonly {
        accountId: string;
        direction: string;
        amountCents: number;
      }[];
    }[];
  };
}): number {
  return state.ledger.postings.reduce((total, posting) => {
    if (!posting.memo.startsWith('Breakdown repair')) return total;
    return (
      total +
      posting.entries.reduce(
        (inner, entry) =>
          inner +
          (entry.accountId === 'repairs' && entry.direction === 'debit'
            ? entry.amountCents
            : 0),
        0,
      )
    );
  }, 0);
}

describe('wear-breakdown capacity readiness', () => {
  test('breakdown notice, persisted resume list, and once-keyed auto-repair charge', async () => {
    const base = await createRun({ seed: '1' });
    const session = createSession({
      ...base,
      state: structuredClone(base.state),
    });
    const start = await invokeTool(session, 'start_work_order', {
      fieldId: 'F-001',
      operation: 'till',
    });
    const woId = String((start.data as Record<string, unknown>).id);
    await invokeTool(session, 'activate_work_order', {
      workOrderId: woId,
      machineId: 'row_crop_tractor_150',
      attachmentId: 'field_cultivator_15ft',
      operatorId: 'W-owner',
    });
    await invokeTool(session, 'end_phase', {});
    const afterWork = session.run.state;
    const broken = afterWork.machinery.machines.find(
      (machine) => machine.machineId === 'row_crop_tractor_150',
    );
    expect(broken?.outOfService).toBe(true);
    expect(broken?.repairResumeWorkOrderIds).toContain(woId);
    expect(broken?.breakdownRepairCents).toBeGreaterThan(0);
    expect(afterWork.notices.some((n) => n.code === 'MACHINE_BREAKDOWN')).toBe(
      true,
    );

    const ready = {
      ...afterWork,
      machinery: {
        ...afterWork.machinery,
        machines: afterWork.machinery.machines.map((machine) =>
          machine.machineId === 'row_crop_tractor_150' &&
          machine.outOfService === true
            ? { ...machine, readyTick: afterWork.clock.ticks }
            : machine,
        ),
      },
    };
    const completed = createMachinerySystem().run(ready, {
      completedClock: ready.clock,
      seed: '1',
    });
    const repaired = completed.machinery.machines.find(
      (machine) => machine.machineId === 'row_crop_tractor_150',
    );
    expect(repaired?.outOfService).toBe(false);
    expect(completed.notices.some((n) => n.code === 'REPAIR_COMPLETED')).toBe(
      true,
    );
    expect(breakdownRepairDebits(completed)).toBe(
      broken?.breakdownRepairCents ?? 0,
    );
    expect(
      completed.workOrders.find((order) => order.id === woId)?.status,
    ).toBe('active');

    // Replaying the completion pass cannot charge the same breakdown twice.
    const replayed = createMachinerySystem().run(completed, {
      completedClock: completed.clock,
      seed: '1',
    });
    expect(breakdownRepairDebits(replayed)).toBe(
      broken?.breakdownRepairCents ?? 0,
    );
  });

  test('capacity publishes per-cause counts, laid-up asset watch names unlay_machine, repair spend is published', async () => {
    const base = await createRun({ seed: '1' });
    const session = createSession({
      ...base,
      state: structuredClone(base.state),
    });
    const machines = base.state.machinery.machines.map((machine, index) => {
      if (index === 0) return { ...machine, condition: 30 };
      if (index === 1) return { ...machine, outOfService: true, readyTick: 99 };
      if (index === 2)
        return {
          ...machine,
          laidUp: true,
          layUpYearIndex: 0,
          layUpThroughYearIndex: 1,
          layUpDay: 1,
        };
      return machine;
    });
    session.run = {
      ...session.run,
      state: {
        ...base.state,
        machinery: { ...base.state.machinery, machines },
      },
    };
    const capacity = await invokeTool(session, 'get_action_capacity', {});
    const capacityData = capacity.data as Record<string, unknown>;
    expect(capacityData.groundedMachines).toBe(1);
    expect(capacityData.outOfServiceMachines).toBe(1);
    expect(capacityData.laidUpMachines).toBe(1);

    const laidUpRow = projectAssetWatch(session.run.state).find(
      (row) => row.assetId === machines[2]?.machineId,
    );
    expect(laidUpRow?.serviceState).toBe('blocked');
    expect(laidUpRow?.enablingTool).toBe('unlay_machine');

    const status = await invokeTool(session, 'get_machinery_status', {});
    expect(
      typeof (status.data as Record<string, unknown>).repairSpendCents,
    ).toBe('number');
    const observation = await invokeTool(session, 'get_observation', {});
    const obsCapacity = (observation.data as Record<string, unknown>)
      .capacity as Record<string, unknown> | undefined;
    expect(typeof obsCapacity?.repairSpendCents).toBe('number');
  });

  test('repair_machine labels the audit quote distinctly from the charged quote', async () => {
    const base = await createRun({ seed: '1' });
    const session = createSession({
      ...base,
      state: structuredClone(base.state),
    });
    const repaired = await invokeTool(session, 'repair_machine', {
      machineId: 'utility_tractor_75',
      conditionGain: 10,
    });
    const data = repaired.data as Record<string, unknown>;
    expect(typeof data.auditFullConditionQuoteCents).toBe('number');
    expect(data.publishedQuoteCents).toBeUndefined();
    expect(data.chargedQuoteCents).toBe(data.costCents);
  });

  test('winter lay-up holds capacity out for the winter and releases at the crop-year rollover', async () => {
    const base = await createRun({ seed: '1' });
    const laidUpState = {
      ...base.state,
      machinery: {
        ...base.state.machinery,
        machines: base.state.machinery.machines.map((machine) => ({
          ...machine,
          laidUp: true,
          layUpYearIndex: 0,
          layUpThroughYearIndex: 1,
          layUpDay: 300,
        })),
      },
    };
    const winterSession = createSession({
      ...base,
      state: structuredClone(laidUpState),
    });
    const winterCapacity = await invokeTool(
      winterSession,
      'get_action_capacity',
      {},
    );
    expect((winterCapacity.data as Record<string, unknown>).machines).toBe(0);
    const springSession = createSession({
      ...base,
      state: structuredClone({
        ...laidUpState,
        clock: { ...laidUpState.clock, yearIndex: 1, day: 1, ticks: 1460 },
      }),
    });
    const springCapacity = await invokeTool(
      springSession,
      'get_action_capacity',
      {},
    );
    expect((springCapacity.data as Record<string, unknown>).machines).toBe(
      base.state.machinery.machines.length,
    );
  });

  test('the four machinery counterfactual lenses are distinct seams, not one collapsed patch', async () => {
    const base = await createRun({ seed: '1' });
    const lensIds = [
      'cold-start-machinery-farmer',
      'equipment-winter-lay-up-farmer',
      'flood-machinery-emergency-farmer',
      '50-machine-age-condition-farmer',
    ] as const;
    const signatures = lensIds.map((id) => {
      const careful = lensArmState(base.state, id, 'careful');
      const control = lensArmState(base.state, id, 'control');
      expect(JSON.stringify(careful)).not.toBe(JSON.stringify(control));
      const arm = careful.machinery.machines[0];
      const armControl = control.machinery.machines[0];
      return JSON.stringify({
        laidUp: arm?.laidUp ?? false,
        laidUpControl: armControl?.laidUp ?? false,
        floodSafe: arm?.floodSafe ?? false,
        floodControl: armControl?.floodSafe ?? false,
        winterDiesel: arm?.winterDiesel ?? false,
        postings: careful.ledger.postings.length,
        condition: arm?.condition,
      });
    });
    expect(new Set(signatures).size).toBe(lensIds.length);
  });
});
