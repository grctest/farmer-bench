import { runDayFromCalendarDate } from '../core/calendar.ts';
import { createRun, snapshot } from '../engine/facade.ts';
import { accountBalanceCents } from '../engine/ledger.ts';
import { createSession, invokeTool } from './dispatcher.ts';

export interface ScriptedRunResult {
  readonly seed: string;
  readonly ticks: number;
  readonly finalHash: string;
  readonly navCents: number;
  readonly harvestedCropLots: number;
  readonly harvestedCropQuantity: number;
  readonly soldCropLots: number;
  readonly cropSaleRevenueCents: number;
}

/** Runs a scripted early-corn crop year only through the public tool dispatcher. */
export async function runScriptedCropYear(
  seed: string,
): Promise<ScriptedRunResult> {
  const run = await createRun({ seed });
  const session = createSession(run);
  const field = run.state.fields[0];
  const machine = run.state.machinery.machines[0];
  const crop = run.catalog.crops.crops.find(
    (candidate) => candidate.id === 'corn_early',
  );
  if (field === undefined || machine === undefined || crop === undefined) {
    throw new TypeError(
      'scripted crop year is missing its field, machine, or crop',
    );
  }
  const seedRate = crop.planting.seed_rates[0];
  if (seedRate === undefined) {
    throw new TypeError('early-corn catalog is missing its seed rate');
  }
  const plantingStart = crop.planting.window.start;
  const plantingEnd = crop.planting.window.end;
  const firstPlantDay = runDayFromCalendarDate(
    plantingStart.month,
    plantingStart.day,
  );
  const lastPlantDay = runDayFromCalendarDate(
    plantingEnd.month,
    plantingEnd.day,
  );
  let planted = false;
  let harvestStarted = false;
  let soldCropLotId: string | null = null;
  const initialTicks = session.run.state.clock.ticks;

  for (let day = 1; day <= 365; day += 1) {
    const state = session.run.state;
    if (state.clock.day !== day || state.clock.phase !== 'morning') {
      throw new TypeError('scripted crop year lost its morning day boundary');
    }
    const currentField = state.fields.find((item) => item.id === field.id);
    if (currentField === undefined) {
      throw new TypeError(`scripted field ${field.id} is missing`);
    }

    if (
      !planted &&
      day >= firstPlantDay &&
      day <= lastPlantDay &&
      currentField.trafficable
    ) {
      const result = await invokeTool(session, 'plant_field', {
        field_id: field.id,
        crop: crop.id,
        seed_units: seedRate.quantity * field.acres,
        machine_id: machine.machineId,
        operator: 'W-owner',
      });
      if (!result.ok) {
        throw new Error(`scripted planting failed: ${result.code}`);
      }
      planted = true;
    }

    if (
      planted &&
      !harvestStarted &&
      currentField.cropStand?.stage === 'mature' &&
      currentField.trafficable
    ) {
      const result = await invokeTool(session, 'harvest_field', {
        field_id: field.id,
        machine_id: machine.machineId,
        operator: 'W-owner',
      });
      if (!result.ok) {
        throw new Error(`scripted harvest failed: ${result.code}`);
      }
      harvestStarted = true;
    }

    const morningEnd = await invokeTool(session, 'end_phase');
    if (!morningEnd.ok) {
      throw new Error(`scripted morning ${day} failed: ${morningEnd.code}`);
    }
    const afternoonEnd = await invokeTool(session, 'end_phase');
    if (!afternoonEnd.ok) {
      throw new Error(`scripted afternoon ${day} failed: ${afternoonEnd.code}`);
    }

    const saleLot = session.run.state.inventory.find(
      (lot) =>
        lot.productId === crop.id &&
        lot.harvestReport !== undefined &&
        lot.quantity > 0,
    );
    if (saleLot !== undefined) {
      const sale = await invokeTool(session, 'sell_spot', {
        crop: crop.id,
        quantity: saleLot.quantity,
      });
      if (!sale.ok) {
        throw new Error(`scripted crop sale failed: ${sale.code}`);
      }
      soldCropLotId = saleLot.id;
    }

    const eveningEnd = await invokeTool(session, 'end_phase');
    if (!eveningEnd.ok) {
      throw new Error(`scripted evening ${day} failed: ${eveningEnd.code}`);
    }
    const nightEnd = await invokeTool(session, 'end_day');
    if (!nightEnd.ok) {
      throw new Error(`scripted night ${day} failed: ${nightEnd.code}`);
    }
  }

  const cropLots = session.run.state.inventory.filter(
    (lot) => lot.productId === crop.id && lot.harvestReport !== undefined,
  );
  const harvestedCropLots = cropLots.length;
  const harvestedCropQuantity = cropLots.reduce(
    (quantity, lot) =>
      quantity +
      Math.round((lot.harvestReport?.harvestedYieldPerAcre ?? 0) * field.acres),
    0,
  );
  const soldCropLots = cropLots.filter(
    (lot) => lot.id === soldCropLotId && lot.quantity === 0,
  ).length;
  const cropSaleRevenueCents = accountBalanceCents(
    session.run.state.ledger,
    'crop_sales',
  );
  if (
    !planted ||
    !harvestStarted ||
    harvestedCropLots === 0 ||
    cropLots.some((lot) => lot.quantity > 0)
  ) {
    const finalField = session.run.state.fields.find(
      (item) => item.id === field.id,
    );
    const cropOrders = session.run.state.workOrders
      .filter((order) => order.effectData !== undefined)
      .map((order) => ({
        id: order.id,
        operation: order.operation,
        status: order.status,
        progressPct: order.progressPct,
        pausedReason: order.pausedReason,
      }));
    throw new Error(
      `scripted crop year did not complete planting and harvest: ${JSON.stringify(
        {
          seed,
          planted,
          harvestStarted,
          harvestedCropLots,
          harvestedCropQuantity,
          soldCropLots,
          cropSaleRevenueCents,
          field: {
            trafficable: finalField?.trafficable,
            cropStage: finalField?.cropStand?.stage,
          },
          cropOrders,
          cropLots,
        },
      )}`,
    );
  }
  const snap = snapshot(session.run);
  return {
    seed,
    ticks: session.run.state.clock.ticks - initialTicks,
    finalHash: snap.stateHash,
    navCents: snap.navCents,
    harvestedCropLots,
    harvestedCropQuantity,
    soldCropLots,
    cropSaleRevenueCents,
  };
}
