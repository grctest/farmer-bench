/**
 * Fixed-seed dispatcher probe (seed 1) for stage 3: batch consumption and the
 * planting hand-off, plus the queued-order path when no planter is configured.
 * Run: bun prompt_results/agent-environmental-readiness-v2/transplant-chill-establishment-farmer/probes/probe-handoff.seed1.ts
 */
import { createRun } from '../../../../src/farmbench/engine/facade.ts';
import { createSession, invokeTool } from '../../../../src/farmbench/runner/dispatcher.ts';
import { seedPopulationForCrop } from '../../../../src/farmbench/catalog/seed-populations.ts';
import { applyZoneDECommit } from '../../../../src/farmbench/engine/crop-zone-commit.ts';

const seed = '1';
const out: Record<string, unknown> = { seed };

function makeReady(
  session: ReturnType<typeof createSession>,
  windowDays: number,
): void {
  const state = session.run.state;
  const store = state.extendedSystems?.transplants;
  const batch = store?.batches[0];
  if (store === undefined || batch === undefined) return;
  session.run = {
    ...session.run,
    state: {
      ...state,
      extendedSystems: {
        ...state.extendedSystems,
        transplants: {
          ...store,
          batches: [
            {
              ...batch,
              readyYearIndex: 0,
              readyDay: state.clock.day,
              readyThroughYearIndex: 0,
              readyThroughDay: state.clock.day + windowDays,
            },
          ],
        },
      },
    },
  };
}

// --- A: hand-off with a configured planter (immediate activation) ----------
{
  const run = await createRun({ seed });
  const session = createSession(run);
  const fieldId = 'F-001';
  await invokeTool(session, 'build_protected_structure', {
    fieldId,
    structureKind: 'greenhouse',
  });
  await invokeTool(session, 'configure_machine', {
    machineId: 'row_crop_tractor_150',
    attachmentId: 'planter_8row',
  });
  const raise = await invokeTool(session, 'raise_transplants', {
    fieldId,
    cropId: 'dry_bean',
    cells: 20000,
  });
  makeReady(session, 10);

  const crop = session.run.catalog.crops.crops.find(
    (candidate) => candidate.id === 'dry_bean',
  );
  const population = crop === undefined ? undefined : seedPopulationForCrop(crop);

  const plant = await invokeTool(session, 'plant_transplants', {
    fieldId,
    batchId: (raise.data as Record<string, unknown>)['batchId'],
    frostOverride: true,
  });
  const state = session.run.state;
  const field = state.fields[0];
  const order = state.workOrders.find(
    (candidate) =>
      candidate.id ===
      ((plant.data as Record<string, unknown>)['workOrderId'] ?? ''),
  );
  const second = await invokeTool(session, 'plant_transplants', {
    fieldId,
    batchId: (raise.data as Record<string, unknown>)['batchId'],
    frostOverride: true,
  });

  let zoneCommitError: string | null = null;
  if (order !== undefined) {
    const zoneId = field?.zones?.[0]?.id;
    if (zoneId !== undefined) {
      try {
        applyZoneDECommit(
          state,
          order,
          zoneId,
          state.clock,
          session.run.catalog.crops,
          seed,
        );
      } catch (error) {
        zoneCommitError = error instanceof Error ? error.message : String(error);
      }
    }
  }

  out.handoffWithConfiguredPlanter = {
    raiseCode: raise.code,
    plantCode: plant.code,
    plantData: plant.data,
    batchCountAfterPlant: state.extendedSystems?.transplants?.batches.length ?? 0,
    fieldMarkers: {
      transplantBonusPct: field?.transplantBonusPct,
      transplantHealthPct: field?.transplantHealthPct,
    },
    order: {
      status: order?.status,
      transplantHealthFactor: (order?.effectData as Record<string, unknown> | undefined)?.[
        'transplantHealthFactor'
      ],
      transplantBonusPct: (order?.effectData as Record<string, unknown> | undefined)?.[
        'transplantBonusPct'
      ],
      populationFactor: (order?.effectData as Record<string, unknown> | undefined)?.[
        'populationFactor'
      ],
      hasBatchSnapshot:
        (order?.effectData as Record<string, unknown> | undefined)?.[
          'transplantBatchSnapshot'
        ] !== undefined,
    },
    secondCallSameBatch: second.code,
    cropPopulation: population,
    maxTransplantCells: 20_000,
    cellsNeededForFullField:
      population === undefined
        ? null
        : Math.round(population.plantedSeedsPerAcre * (field?.acres ?? 0)),
    zoneCommitError,
  };
}

// --- B: hand-off on a fresh farm without a configured planter --------------
{
  const run = await createRun({ seed });
  const session = createSession(run);
  const fieldId = 'F-001';
  await invokeTool(session, 'build_protected_structure', {
    fieldId,
    structureKind: 'greenhouse',
  });
  const raise = await invokeTool(session, 'raise_transplants', {
    fieldId,
    cropId: 'dry_bean',
    cells: 20000,
  });
  makeReady(session, 10);
  const batchId = (raise.data as Record<string, unknown>)['batchId'];

  const plant = await invokeTool(session, 'plant_transplants', {
    fieldId,
    batchId,
    frostOverride: true,
  });
  const afterPlant = session.run.state;
  const queuedOrderId =
    ((plant.data as Record<string, unknown>)['workOrderId'] as string | undefined) ??
    afterPlant.workOrders[0]?.id ??
    '';
  const statusAfterPlant = afterPlant.workOrders[0]?.status;

  const activate = await invokeTool(session, 'activate_work_order', {
    workOrderId: queuedOrderId,
    machineId: 'row_crop_tractor_150',
    operatorId: 'W-owner',
  });
  const afterActivate = session.run.state.workOrders[0]?.status;

  await invokeTool(session, 'configure_machine', {
    machineId: 'row_crop_tractor_150',
    attachmentId: 'planter_8row',
  });
  const activateAgain = await invokeTool(session, 'activate_work_order', {
    workOrderId: queuedOrderId,
    machineId: 'row_crop_tractor_150',
    operatorId: 'W-owner',
    attachmentId: 'planter_8row',
  });
  const afterActivateAgain = session.run.state.workOrders[0]?.status;

  const retry = await invokeTool(session, 'plant_transplants', {
    fieldId,
    batchId,
    frostOverride: true,
  });
  const finalState = session.run.state;

  out.handoffWithoutConfiguredPlanter = {
    plantCode: plant.code,
    plantData: plant.data,
    batchCountAfterPlant:
      finalState.extendedSystems?.transplants?.batches.length ?? 0,
    fieldMarkers: {
      transplantBonusPct: finalState.fields[0]?.transplantBonusPct,
      transplantHealthPct: finalState.fields[0]?.transplantHealthPct,
    },
    orderStatusAfterPlant: statusAfterPlant,
    activateCode: activate.code,
    activateData: activate.data,
    orderStatusAfterActivate: afterActivate,
    activateAfterConfigureCode: activateAgain.code,
    activateAfterConfigureData: activateAgain.data,
    orderStatusAfterActivateAgain: afterActivateAgain,
    retryPlantCode: retry.code,
    retryPlantData: retry.data,
  };
}

console.log(JSON.stringify(out, null, 2));