/**
 * Scripted-run recovery helpers.
 *
 * Purpose: keep the long year lifecycle focused on field operations by housing
 * the daily machinery restoration and cash-reserve draw in one reviewable
 * module. Owner: scripted runner. Sync: the accepted error codes mirror the
 * dispatcher's work-order activation and lending contracts; update both when a
 * guard starts returning a new code.
 */
import { machineGrounded } from '../engine/machinery.ts';
import type { ToolSession } from './dispatcher.ts';

/** Tool invocation shape shared by the dispatcher and direct scripted paths. */
export type ScriptedInvoke = (
  name: string,
  args?: unknown,
) =>
  | Promise<{ readonly ok: boolean; readonly code: string }>
  | { readonly ok: boolean; readonly code: string };

/** Machine ids a scripted field needs restored before its work each day. */
interface ScriptedMachineryIds {
  readonly fieldId: string;
  readonly primaryMachineId: string;
  readonly plantMachineId: string;
  readonly implementMachineId: string;
  readonly harvestMachineId: string;
  readonly headerId?: string;
}

/**
 * Repairs and resumes the machinery a scripted field relies on before work.
 *
 * Purpose: keep the long year loop reviewable by isolating the daily recovery
 * pass that books repairs once per outage and reactivates paused orders.
 * Owner: scripted runner. Sync: mirrors the work-order activation guards; any
 * new accepted error code must be added here and in the dispatcher contract.
 */
// @lat: [[runner-internals#Scripted recovery]]
export async function recoverScriptedMachinery(
  session: ToolSession,
  invoke: ScriptedInvoke,
  ids: ScriptedMachineryIds,
): Promise<void> {
  const pausedCropOrders = session.run.state.workOrders.filter(
    (order) =>
      order.fieldId === ids.fieldId &&
      order.effectData !== undefined &&
      (order.status === 'paused_operator' ||
        order.status === 'paused_weather' ||
        order.status === 'queued') &&
      (order.machineId !== null || order.status === 'queued'),
  );
  for (const order of pausedCropOrders) {
    const boundMachineId = order.machineId ?? ids.harvestMachineId;
    const machineState = session.run.state.machinery.machines.find(
      (item) => item.machineId === boundMachineId,
    );
    if (machineState === undefined) {
      throw new TypeError(
        `paused crop work order ${order.id} references a missing machine`,
      );
    }
    // Repairs now take calendar downtime (09): book once per outage and
    // wait for the ready tick instead of re-booking every day. A pending
    // readyTick means the shop already owns the machine.
    const awaitingShop =
      machineState.outOfService === true &&
      machineState.readyTick !== undefined;
    if (
      !awaitingShop &&
      (machineState.outOfService === true || machineGrounded(machineState))
    ) {
      const repair = await invoke('repair_machine', {
        machineId: machineState.machineId,
        conditionGain: 20,
      });
      if (!repair.ok && repair.code !== 'MACHINE_AT_FULL_CONDITION') {
        if (repair.code === 'INSUFFICIENT_CASH') {
          continue;
        }
        throw new Error(`scripted machine repair failed: ${repair.code}`);
      }
    }
    if (order.operation === 'harvest') {
      const headerId =
        order.configuredHeaderId ??
        (order.effectData?.kind === 'harvest_crop'
          ? order.effectData.headerId
          : undefined);
      const headerMachine = session.run.state.machinery.machines.find(
        (item) => item.machineId === headerId || item.equipmentId === headerId,
      );
      if (
        headerMachine !== undefined &&
        (headerMachine.outOfService === true ||
          machineGrounded(headerMachine)) &&
        !(
          headerMachine.outOfService === true &&
          headerMachine.readyTick !== undefined
        )
      ) {
        const repair = await invoke('repair_machine', {
          machineId: headerMachine.machineId,
          conditionGain: 20,
        });
        if (
          !repair.ok &&
          repair.code !== 'MACHINE_AT_FULL_CONDITION' &&
          repair.code !== 'INSUFFICIENT_CASH'
        ) {
          throw new Error(`scripted header repair failed: ${repair.code}`);
        }
      }
    }
    const recoveryMachine = session.run.state.machinery.machines.find(
      (item) => item.machineId === boundMachineId,
    );
    if (
      recoveryMachine?.outOfService === true ||
      (recoveryMachine !== undefined && machineGrounded(recoveryMachine))
    ) {
      continue;
    }
    const resume = await invoke('activate_work_order', {
      id: order.id,
      machineId: machineState.machineId,
      operatorId: 'W-owner',
    });
    if (
      !resume.ok &&
      resume.code !== 'SMOKE_RESTRICTED' &&
      resume.code !== 'LIGHTNING_WINDOW' &&
      resume.code !== 'OPERATOR_EXHAUSTED' &&
      resume.code !== 'OWNER_HOURS_EXCEEDED' &&
      resume.code !== 'MACHINE_OUT_OF_SERVICE'
    ) {
      throw new Error(`scripted work-order recovery failed: ${resume.code}`);
    }
  }
  const activeMachine = session.run.state.machinery.machines.find(
    (item) => item.machineId === ids.primaryMachineId,
  );
  if (activeMachine === undefined) {
    throw new TypeError(`scripted machine ${ids.primaryMachineId} is missing`);
  }
  if (
    activeMachine.condition <= 0 ||
    activeMachine.outOfService === true ||
    machineGrounded(activeMachine)
  ) {
    const awaitingShop =
      activeMachine.outOfService === true &&
      activeMachine.readyTick !== undefined;
    if (!awaitingShop) {
      const repair = await invoke('repair_machine', {
        machineId: activeMachine.machineId,
        conditionGain: 20,
      });
      if (!repair.ok) {
        throw new Error(`scripted machine repair failed: ${repair.code}`);
      }
    }
  }
  const cropHeaderState = session.run.state.machinery.machines.find(
    (item) => ids.headerId !== undefined && item.equipmentId === ids.headerId,
  );
  const workMachineIds = [
    ids.plantMachineId,
    ids.implementMachineId,
    ids.harvestMachineId,
    ...(cropHeaderState === undefined ? [] : [cropHeaderState.machineId]),
  ];
  for (const machineId of workMachineIds) {
    if (machineId === ids.primaryMachineId) continue;
    const workMachine = session.run.state.machinery.machines.find(
      (item) => item.machineId === machineId,
    );
    if (workMachine === undefined) continue;
    if (
      workMachine.condition <= 0 ||
      workMachine.outOfService === true ||
      machineGrounded(workMachine)
    ) {
      const awaitingShop =
        workMachine.outOfService === true &&
        workMachine.readyTick !== undefined;
      if (!awaitingShop) {
        const repair = await invoke('repair_machine', {
          machineId,
          conditionGain: 45,
        });
        if (
          !repair.ok &&
          repair.code !== 'MACHINE_AT_FULL_CONDITION' &&
          repair.code !== 'INSUFFICIENT_CASH'
        ) {
          throw new Error(`scripted machine repair failed: ${repair.code}`);
        }
      }
    }
  }
}

/**
 * Draws operating credit when a scripted run dips below its cash reserve.
 *
 * Purpose: keep the reserve invariant in one place so the year loop stays
 * focused on field operations. Owner: scripted runner. Sync: the reserve target
 * must stay below the operating-line limit; draw failures abort the scenario so
 * a hidden bailout cannot make a result look healthier than the farm is.
 */
export async function borrowScriptedOperatingReserve(
  session: ToolSession,
  invoke: ScriptedInvoke,
  reserveCents: number,
): Promise<void> {
  const state = session.run.state;
  if (state.finance.cashCents >= reserveCents) return;
  const availableCreditCents = Math.max(
    0,
    state.finance.operatingLineCents - state.finance.debtCents,
  );
  const amountCents = Math.min(
    reserveCents - state.finance.cashCents,
    availableCreditCents,
  );
  if (amountCents > 0) {
    const borrowing = await invoke('borrow_operating_line', { amountCents });
    if (!borrowing.ok) {
      throw new Error(`scripted operating-line draw failed: ${borrowing.code}`);
    }
  }
}
