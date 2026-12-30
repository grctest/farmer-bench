/**
 * Fixed-seed probe for the irrigation-winterisation farmer lens (prompt 50).
 * Exercises the public tool surface through the dispatcher with seed "1".
 * Run: bun prompt_results/agent-environmental-readiness-v2/irrigation-winterisation-farmer/probes/probe-winterisation.seed1.ts
 */
import { createRun } from '../../../../src/farmbench/engine/facade.ts';
import { weatherForRunDay } from '../../../../src/farmbench/engine/weather.ts';
import {
  applyBurstToField,
  BURST_PIPE_REPAIR_COST_CENTS,
  BURST_REPAIR_WINDOW_DAYS,
  burstActive,
  burstPipeOutcome,
  clearBurstFromField,
  hasIrrigationSystem,
  WINTERISATION_COST_CENTS,
  WINTERISATION_DEADLINE_DAY,
  winterisationStatus,
} from '../../../../src/farmbench/engine/water-rights.ts';
import { computeNav } from '../../../../src/farmbench/engine/scoring.ts';
import {
  lensArmState,
  lensCounterfactualSpec,
} from '../../../../src/farmbench/runner/lifecycle-drivers-environmental.ts';
import { runLensCounterfactual } from '../../../../src/farmbench/runner/scenario-library.ts';
import {
  createSession,
  invokeTool,
} from '../../../../src/farmbench/runner/dispatcher.ts';
import type { FarmState } from '../../../../src/farmbench/engine/state/types.ts';

const out: Record<string, unknown> = {};
const SEED = '1';

function armedClock(session: ReturnType<typeof createSession>, day: number) {
  const current = session.run.state;
  session.run = {
    ...session.run,
    state: {
      ...current,
      clock: {
        ...current.clock,
        day,
        ticks: (day - 1) * 4,
        phase: 'morning' as const,
      },
    },
  };
}

async function armedSession(day: number, withWaterRight = true) {
  const run = await createRun({ seed: SEED });
  const session = createSession(run);
  if (withWaterRight) {
    await invokeTool(session, 'buy_water_right', {
      fieldId: 'F-001',
      sourceId: 'domestic_well',
      years: 1,
    });
  }
  armedClock(session, day);
  return session;
}

function burstNotices(state: FarmState) {
  return state.notices.filter((notice) => notice.code === 'BURST_PIPE');
}

function burstPostings(state: FarmState) {
  return state.ledger.postings.filter((posting) =>
    /Burst irrigation pipe repair/i.test(posting.memo),
  );
}

// ---------------------------------------------------------------- 1. pure engine anchors
out.pure = {
  WINTERISATION_DEADLINE_DAY,
  WINTERISATION_COST_CENTS,
  BURST_PIPE_REPAIR_COST_CENTS,
  BURST_REPAIR_WINDOW_DAYS,
  winterisationStatus: {
    'unmarked day 280 (deadline day, not overdue)': winterisationStatus({
      yearIndex: 0,
      day: 280,
    }),
    'unmarked day 281 (overdue)': winterisationStatus({
      yearIndex: 0,
      day: 281,
    }),
    'stamped day 275, checked day 280': winterisationStatus({
      winterisedYearIndex: 0,
      winterisedDay: 275,
      yearIndex: 0,
      day: 280,
    }),
    'stamped day 275, checked year 1': winterisationStatus({
      winterisedYearIndex: 0,
      winterisedDay: 275,
      yearIndex: 1,
      day: 281,
    }),
    'stamped later than checked day': winterisationStatus({
      winterisedYearIndex: 0,
      winterisedDay: 300,
      yearIndex: 0,
      day: 290,
    }),
  },
  burstPipeOutcome: {
    'winterised + overdue + cold': burstPipeOutcome({
      winterised: true,
      overdue: true,
      coldSnap: true,
      day: 285,
      yearIndex: 0,
    }),
    'unwinterised + not overdue + cold': burstPipeOutcome({
      winterised: false,
      overdue: false,
      coldSnap: true,
      day: 280,
      yearIndex: 0,
    }),
    'unwinterised + overdue + warm': burstPipeOutcome({
      winterised: false,
      overdue: true,
      coldSnap: false,
      day: 285,
      yearIndex: 0,
    }),
    'unwinterised + overdue + cold': burstPipeOutcome({
      winterised: false,
      overdue: true,
      coldSnap: true,
      day: 285,
      yearIndex: 0,
    }),
  },
  hasIrrigationSystem: {
    'dryland (no right, no pivot)': hasIrrigationSystem({
      fieldId: 'F-001',
    }),
    'pivot uniformity only': hasIrrigationSystem({
      fieldId: 'F-001',
      pivotUniformityPct: 95,
    }),
    'right on field': hasIrrigationSystem({
      water: {
        rights: [{ id: 'WR-F-001' } as never],
        wells: [],
      } as never,
      fieldId: 'F-001',
    }),
    'right on other field': hasIrrigationSystem({
      water: {
        rights: [{ id: 'WR-F-002' } as never],
        wells: [],
      } as never,
      fieldId: 'F-001',
    }),
    'well on field': hasIrrigationSystem({
      water: {
        rights: [],
        wells: [{ id: 'WELL-F-001' } as never],
      } as never,
      fieldId: 'F-001',
    }),
  },
  burstStampLifecycle: (() => {
    const field = { id: 'F-001' } as FarmState['fields'][number];
    const stamped = applyBurstToField(field, {
      failed: true,
      repairCostCents: BURST_PIPE_REPAIR_COST_CENTS,
      burstUntilDay: 306,
    });
    const clock = {
      yearIndex: 0,
      day: 290,
      phase: 'morning' as const,
      ticks: 1156,
    };
    const cleared = clearBurstFromField(stamped);
    return {
      stampedUntil: stamped.burstUntilDay ?? null,
      activeAt290: burstActive(stamped, clock),
      clearedUntil: cleared.burstUntilDay ?? null,
      activeAfterClear: burstActive(cleared, clock),
    };
  })(),
};

// ---------------------------------------------------------------- 2. seed-1 freeze nights
{
  const run = await createRun({ seed: SEED });
  const coldNights: number[] = [];
  for (let day = 275; day <= 310; day++) {
    const weather = weatherForRunDay({
      seed: SEED,
      climate: run.state.climate,
      yearIndex: 0,
      day,
    });
    if (weather.tMinC < 0) coldNights.push(day);
  }
  out.seedOneFreeze = {
    firstColdNightFrom275: coldNights[0] ?? null,
    coldNightCount275to310: coldNights.length,
    night285MinC: weatherForRunDay({
      seed: SEED,
      climate: run.state.climate,
      yearIndex: 0,
      day: 285,
    }).tMinC,
  };
}

// ---------------------------------------------------------------- 3. orientation
{
  const session = await armedSession(1);
  const status = await invokeTool(session, 'get_winterisation_status', {});
  const water = await invokeTool(session, 'get_water_status', {});
  const obs = await invokeTool(session, 'get_observation', {});
  out.orientationDay1 = {
    winterisationStatus: status.data,
    waterStatusField: ((water.data as any).fields ?? []).map(
      (field: any) => ({
        fieldId: field.fieldId,
        winterisation: field.winterisation,
        burst: field.burst,
      }),
    ),
    observationInfrastructureWinterisation: (obs.data as any).infrastructure
      ?.winterisation,
  };
}

// ---------------------------------------------------------------- 4. deadline window + alert
{
  const session266 = await armedSession(266);
  const obs266 = await invokeTool(session266, 'get_observation', {});
  out.deadline = {
    alertDay266: ((obs266.data as any).alerts ?? [])
      .filter((alert: any) => /winterisation/i.test(alert.id ?? ''))
      .map((alert: any) => ({
        id: alert.id,
        severity: alert.severity,
        enablingTool: alert.enablingTool,
        message: alert.message,
      })),
  };
  const session280 = await armedSession(280);
  const w280 = await invokeTool(session280, 'get_winterisation_status', {});
  const session281 = await armedSession(281);
  const w281 = await invokeTool(session281, 'get_winterisation_status', {});
  const obs281 = await invokeTool(session281, 'get_observation', {});
  out.deadline.day280 = (w280.data as any).fields;
  out.deadline.day281 = (w281.data as any).fields;
  out.deadline.observationDueCountDay281 = (
    obs281.data as any
  ).infrastructure?.winterisation?.dueCount;

  // Ungated aggregate check: a dryland field (no system) after the deadline.
  const dryland = await armedSession(281, false);
  const dryObs = await invokeTool(dryland, 'get_observation', {});
  const dryStatus = await invokeTool(dryland, 'get_winterisation_status', {});
  out.deadline.drylandDay281 = {
    observationDueCount: (dryObs.data as any).infrastructure?.winterisation
      ?.dueCount,
    winterisationStatusFields: (dryStatus.data as any).fields,
  };
}

// ---------------------------------------------------------------- 5. close-out action
{
  const session = await armedSession(275);
  const cashBefore = session.run.state.finance.cashCents;
  const postingsBefore = session.run.state.ledger.postings.length;
  const first = await invokeTool(session, 'winterise_irrigation', {
    fieldId: 'F-001',
  });
  const field = session.run.state.fields.find((item) => item.id === 'F-001');
  out.closeOut = {
    code: first.code,
    data: first.data,
    cashDelta: cashBefore - session.run.state.finance.cashCents,
    newPostings: session.run.state.ledger.postings.length - postingsBefore,
    lastPosting: session.run.state.ledger.postings.at(-1),
    fieldStamp: {
      winterisedYearIndex: field?.winterisedYearIndex ?? null,
      winterisedDay: field?.winterisedDay ?? null,
    },
    secondCall: await (async () => {
      const second = await invokeTool(session, 'winterise_irrigation', {
        fieldId: 'F-001',
      });
      return { code: second.code, data: second.data };
    })(),
    statusAfter: (await invokeTool(session, 'get_winterisation_status', {}))
      .data,
  };
  const opsSession = await armedSession(275);
  const ops = await invokeTool(opsSession, 'manage_water_ops', {
    action: 'winterise',
    fieldId: 'F-001',
  });
  out.closeOut.manageWaterOpsWinterise = {
    code: ops.code,
    data: ops.data,
    stamp:
      opsSession.run.state.fields.find((item) => item.id === 'F-001')
        ?.winterisedDay ?? null,
  };
}

// ---------------------------------------------------------------- 5b. servicePivot does not winterise
{
  const session = await armedSession(285);
  const before = session.run.state.finance.cashCents;
  const pivot = await invokeTool(session, 'manage_water_ops', {
    action: 'pivot',
    fieldId: 'F-001',
  });
  const field = session.run.state.fields.find((item) => item.id === 'F-001');
  out.pivotService = {
    code: pivot.code,
    data: pivot.data,
    cashDelta: before - session.run.state.finance.cashCents,
    uniformityPct: field?.pivotUniformityPct ?? null,
    winterisedDay: field?.winterisedDay ?? null,
    statusAfter: (await invokeTool(session, 'get_winterisation_status', {}))
      .data,
  };
}

// ---------------------------------------------------------------- 5c. late winterise still protects
{
  const session = await armedSession(285);
  const late = await invokeTool(session, 'winterise_irrigation', {
    fieldId: 'F-001',
  });
  for (let i = 0; i < 3; i++) await invokeTool(session, 'end_phase', {});
  const state = session.run.state;
  out.lateWinterise = {
    code: late.code,
    data: late.data,
    noticesAfterNight: burstNotices(state).length,
    burstUntilDay: state.fields[0].burstUntilDay ?? null,
  };
}

// ---------------------------------------------------------------- 6. cold snap bursts un-winterised
{
  const session = await armedSession(285);
  const before = session.run.state;
  for (let i = 0; i < 3; i++) await invokeTool(session, 'end_phase', {});
  const state = session.run.state;
  out.coldSnap = {
    endClock: state.clock,
    burstNotices: burstNotices(state),
    field: {
      burstUntilDay: state.fields[0].burstUntilDay ?? null,
      burstCostPosted: (state.fields[0] as any).burstCostPosted ?? null,
    },
    burstPostings: burstPostings(state),
    postingsDelta: state.ledger.postings.length - before.ledger.postings.length,
    statusAfter: (await invokeTool(session, 'get_winterisation_status', {}))
      .data,
  };
}

// ---------------------------------------------------------------- 7. repair + recovery
{
  const session = await armedSession(285);
  for (let i = 0; i < 3; i++) await invokeTool(session, 'end_phase', {});
  await invokeTool(session, 'end_day', {});
  // Warm the ground so the irrigation order gate is reachable for the burst check.
  const warm = session.run.state;
  session.run = {
    ...session.run,
    state: {
      ...warm,
      fields: warm.fields.map((field) => ({
        ...field,
        soil: { ...field.soil, temperatureC: 15 },
      })),
    },
  };
  const preRepair = await invokeTool(session, 'irrigate_field', {
    fieldId: 'F-001',
    mm: 10,
  });
  const cashBefore = session.run.state.finance.cashCents;
  const postingsBefore = session.run.state.ledger.postings.length;
  const repair = await invokeTool(session, 'repair_burst_pipe', {
    fieldId: 'F-001',
  });
  const afterRepair = session.run.state;
  const postRepairIrr = await invokeTool(session, 'irrigate_field', {
    fieldId: 'F-001',
    mm: 1,
  });
  const repairAgain = await invokeTool(session, 'repair_burst_pipe', {
    fieldId: 'F-001',
  });
  const statusAfter = await invokeTool(session, 'get_winterisation_status', {});
  out.repairRecovery = {
    irrigateBeforeRepair: { code: preRepair.code, data: preRepair.data },
    repair: { code: repair.code, data: repair.data },
    cashDeltaOnRepair: cashBefore - afterRepair.finance.cashCents,
    postingsDeltaOnRepair:
      afterRepair.ledger.postings.length - postingsBefore,
    fieldAfterRepair: {
      burstUntilDay: afterRepair.fields[0].burstUntilDay ?? null,
      burstCostPosted: (afterRepair.fields[0] as any).burstCostPosted ?? null,
    },
    irrigateAfterRepair: {
      code: postRepairIrr.code,
      data: postRepairIrr.data,
    },
    repairAgain: { code: repairAgain.code, data: repairAgain.data },
    statusAfter: statusAfter.data,
  };
}

// ---------------------------------------------------------------- 7b. repeat freeze same year after repair
{
  const session = await armedSession(285);
  for (let i = 0; i < 3; i++) await invokeTool(session, 'end_phase', {});
  await invokeTool(session, 'end_day', {});
  const repaired = await invokeTool(session, 'repair_burst_pipe', {
    fieldId: 'F-001',
  });
  for (let i = 0; i < 3; i++) await invokeTool(session, 'end_phase', {});
  const state = session.run.state;
  out.repeatFreeze = {
    repairCode: repaired.code,
    noticesAfterNextColdNight: burstNotices(state).length,
    fieldBurstUntilDay: state.fields[0].burstUntilDay ?? null,
    burstPostings: burstPostings(state).length,
    clock: state.clock,
  };
}

// ---------------------------------------------------------------- 8. profit lens
{
  const run = await createRun({ seed: SEED });
  const spec = lensCounterfactualSpec('irrigation-winterisation-farmer');
  const carefulState = lensArmState(run.state, spec.id, 'careful');
  const controlState = lensArmState(run.state, spec.id, 'control');
  out.profitLensSpec = {
    id: spec.id,
    seam: spec.seam,
    arms: spec.arms,
    metric: spec.metric,
    proxy: spec.proxy === true,
    horizonDays: spec.horizonDays ?? null,
    carefulFieldSoil: {
      waterMm: carefulState.fields[0].soil.waterMm,
      nitrogenKgHa: carefulState.fields[0].soil.nitrogenKgHa,
      phosphorusKgHa: carefulState.fields[0].soil.phosphorusKgHa,
      potassiumKgHa: carefulState.fields[0].soil.potassiumKgHa,
    },
    controlFieldSoil: {
      waterMm: controlState.fields[0].soil.waterMm,
      nitrogenKgHa: controlState.fields[0].soil.nitrogenKgHa,
      phosphorusKgHa: controlState.fields[0].soil.phosphorusKgHa,
      potassiumKgHa: controlState.fields[0].soil.potassiumKgHa,
    },
    carefulTouchesWinterisation:
      carefulState.fields.some(
        (field) => field.winterisedYearIndex !== undefined,
      ),
    controlTouchesWinterisation:
      controlState.fields.some(
        (field) => field.winterisedYearIndex !== undefined,
      ),
    carefulNavCents: computeNav(carefulState).total,
    controlNavCents: computeNav(controlState).total,
  };
  const lens = await runLensCounterfactual(spec.id, SEED);
  out.profitLensRun = {
    lens: lens.lens,
    seed: lens.seed,
    arms: lens.arms,
    metric: lens.metric,
    carefulNavCents: lens.carefulNavCents,
    controlNavCents: lens.controlNavCents,
    navDeltaCents: lens.navDeltaCents,
    deltaCents: lens.deltaCents,
    carefulHash: lens.carefulHash,
    controlHash: lens.controlHash,
    pass: lens.pass,
    proxy: lens.proxy === true,
  };
  out.profitLedger = {
    winteriseCostCents: WINTERISATION_COST_CENTS,
    burstRepairCostCents: BURST_PIPE_REPAIR_COST_CENTS,
    closeOutSavingCents:
      BURST_PIPE_REPAIR_COST_CENTS - WINTERISATION_COST_CENTS,
    repairWindowDays: BURST_REPAIR_WINDOW_DAYS,
  };
}

console.log(JSON.stringify(out, null, 2));
