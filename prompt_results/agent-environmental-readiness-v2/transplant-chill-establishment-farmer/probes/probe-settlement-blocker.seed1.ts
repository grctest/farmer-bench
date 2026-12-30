/**
 * Fixed-seed dispatcher probe (seed 1) for the hand-off settlement blocker:
 * 1) default zoned field: the first tick after an active transplant order
 *    throws from zone plant validation (populationFactor below 0.2);
 * 2) standard whole-field path: applyPlantCompletion rejects the sanitized
 *    transplant population factor as inconsistent seed data.
 * Run: bun prompt_results/agent-environmental-readiness-v2/transplant-chill-establishment-farmer/probes/probe-settlement-blocker.seed1.ts
 */
import { createRun } from '../../../../src/farmbench/engine/facade.ts';
import { createSession, invokeTool } from '../../../../src/farmbench/runner/dispatcher.ts';
import { applyCropWorkOrderCompletion } from '../../../../src/farmbench/engine/crop-completion.ts';

const seed = '1';
const out: Record<string, unknown> = { seed };

function makeReady(session: ReturnType<typeof createSession>): void {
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
              readyThroughDay: state.clock.day + 10,
            },
          ],
        },
      },
    },
  };
}

// --- default zoned opening field ------------------------------------------------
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
  makeReady(session);
  const plant = await invokeTool(session, 'plant_transplants', {
    fieldId,
    batchId: (raise.data as Record<string, unknown>)['batchId'],
    frostOverride: true,
  });
  const order = session.run.state.workOrders[0];
  let tickError: string | null = null;
  let tickClock: unknown = null;
  try {
    const ended = await invokeTool(session, 'end_phase');
    tickClock = ended.code;
  } catch (error) {
    tickError = error instanceof Error ? error.message : String(error);
  }
  out.zonedDefaultField = {
    plantCode: plant.code,
    orderStatus: order?.status,
    orderPopulationFactor: (order?.effectData as Record<string, unknown> | undefined)?.[
      'populationFactor'
    ],
    orderTransplantHealthFactor:
      (order?.effectData as Record<string, unknown> | undefined)?.[
        'transplantHealthFactor'
      ],
    tickError,
    tickClock,
  };
}

// --- standard whole-field path (zones removed in memory) -----------------------
{
  const run = await createRun({ seed });
  const state = run.state;
  const field = state.fields[0];
  if (field !== undefined) {
    const { zones: _zones, zoneSoils: _zoneSoils, ...unzoned } = field;
    const session = createSession({
      ...run,
      state: { ...state, fields: [unzoned] },
    });
    const fieldId = unzoned.id;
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
    makeReady(session);
    const plant = await invokeTool(session, 'plant_transplants', {
      fieldId,
      batchId: (raise.data as Record<string, unknown>)['batchId'],
      frostOverride: true,
    });
    const current = session.run.state;
    const order = current.workOrders[0];
    let completionError: string | null = null;
    if (order !== undefined) {
      try {
        applyCropWorkOrderCompletion(
          current,
          order,
          session.run.catalog.crops,
          current.clock,
          session.run.catalog.grainHandling,
          seed,
        );
      } catch (error) {
        completionError =
          error instanceof Error ? error.message : String(error);
      }
    }
    out.standardWholeField = {
      plantCode: plant.code,
      orderStatus: order?.status,
      orderSeedUnits:
        (order?.effectData as Record<string, unknown> | undefined)?.[
          'seedUnits'
        ],
      orderPopulationFactor:
        (order?.effectData as Record<string, unknown> | undefined)?.[
          'populationFactor'
        ],
      completionError,
    };
  }
}

console.log(JSON.stringify(out, null, 2));