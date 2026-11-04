import { runDayFromCalendarDate } from '../core/calendar.ts';
import { createRun, snapshot } from '../engine/facade.ts';
import { createSession, invokeTool } from './dispatcher.ts';

export interface ScriptedRunResult {
  readonly seed: string;
  readonly ticks: number;
  readonly finalHash: string;
  readonly navCents: number;
  readonly harvestedCropLots: number;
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

    const pausedHarvest = state.workOrders.find(
      (order) =>
        order.effectData?.kind === 'harvest_crop' &&
        order.status === 'paused_weather',
    );
    if (pausedHarvest !== undefined && currentField.trafficable) {
      const result = await invokeTool(session, 'activate_work_order', {
        id: pausedHarvest.id,
        machine_id: machine.machineId,
        operator: 'W-owner',
      });
      if (!result.ok) {
        throw new Error(`scripted harvest resume failed: ${result.code}`);
      }
    }

    const result = await invokeTool(session, 'end_day');
    if (!result.ok) {
      throw new Error(`scripted day ${day} failed: ${result.code}`);
    }
  }

  const harvestedCropLots = session.run.state.inventory.filter(
    (lot) => lot.productId === crop.id && lot.harvestReport !== undefined,
  ).length;
  if (!planted || !harvestStarted || harvestedCropLots === 0) {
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
          field: {
            trafficable: finalField?.trafficable,
            cropStage: finalField?.cropStand?.stage,
          },
          cropOrders,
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
  };
}
