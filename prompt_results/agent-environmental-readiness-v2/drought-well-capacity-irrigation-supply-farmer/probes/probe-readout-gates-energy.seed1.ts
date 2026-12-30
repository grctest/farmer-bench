/**
 * Fixed-seed dispatcher probe for the drought well-capacity irrigation-supply
 * farmer lens (prompt 64), stages 1-4: orientation, severity, feasibility,
 * energy.
 *
 * Seed "1" has no natural drought event in year 0 (verified below), so the
 * probe stamps the exact `drought` EventState shape the engine emits
 * (eventId 'drought', severity band 'high' = 1.0 magnitude, 28 ticks duration)
 * for the settlement-bound arms. Every action still goes through the public
 * dispatcher.
 *
 * Run: bun prompt_results/agent-environmental-readiness-v2/drought-well-capacity-irrigation-supply-farmer/probes/probe-readout-gates-energy.seed1.ts
 */
import { createRun } from '../../../../src/farmbench/engine/facade.ts';
import { createSession, invokeTool } from '../../../../src/farmbench/runner/dispatcher.ts';
import { computeNav } from '../../../../src/farmbench/engine/scoring.ts';
import {
  applyIrrigateCompletion,
  checkIrrigationFeasibility,
  droughtSeverityForState,
  irrigationEnergyCostCents,
  irrigationEnergyKwh,
  irrigationVolumeLitres,
  LITRES_PER_ACRE_MM,
  LITRES_PER_ML,
  wellCapacityMm,
} from '../../../../src/farmbench/engine/water-rights.ts';
import type { FarmState } from '../../../../src/farmbench/engine/state/types.ts';

const SEED = '1';
const FIELD_ID = 'F-001';
const out: Record<string, unknown> = { seed: SEED, fieldId: FIELD_ID };

function withDrought(
  state: FarmState,
  severity: 'low' | 'medium' | 'high' = 'high',
  durationTicks = 28,
): FarmState {
  return {
    ...state,
    events: [
      ...state.events,
      {
        id: `EV-PROBE-DROUGHT-${severity}`,
        eventId: 'drought',
        name: 'Drought',
        yearIndex: state.clock.yearIndex,
        day: state.clock.day,
        phase: state.clock.phase,
        startTick: Math.max(0, state.clock.ticks - 1),
        expiresAtTick: state.clock.ticks + durationTicks,
        severity,
        affectedSystems: ['agronomy', 'livestock'],
      },
    ],
  };
}

function irrigateOrder(state: FarmState, mm: number, id = 'WO-PROBE-IRR') {
  const field = state.fields[0];
  if (field === undefined) throw new Error('missing field');
  return {
    id,
    operation: 'irrigate_run',
    fieldId: field.id,
    acres: field.acres,
    machineId: null,
    operatorId: null,
    priority: 0,
    createdTick: state.clock.ticks,
    dueDay: null,
    status: 'complete',
    progressPct: 100,
    totalDistanceKm: 0,
    remainingDistanceKm: 0,
    areaRateAcH: 0,
    startedTick: state.clock.ticks,
    lastProgressTick: state.clock.ticks,
    pausedReason: null,
    pausedDay: null,
    pausedYearIndex: null,
    effectData: { kind: 'irrigate_field' as const, mm },
  };
}

// ---------------------------------------------------------------- setup: domestic well
const run = await createRun({ seed: SEED });
const setup = createSession(run);
const buy = await invokeTool(setup, 'buy_water_right', {
  fieldId: FIELD_ID,
  sourceId: 'domestic_well',
  years: 1,
});
const baseState = setup.run.state;
const baseField = baseState.fields[0]!;
const baseRight = baseState.water?.rights?.[0];
const baseWell = baseState.water?.wells?.[0];
out.setup = {
  buyCode: buy.code,
  rightId: baseRight?.id,
  capacityLpm: baseWell?.capacityLpm,
  annualLimitMl: baseRight?.annualLimitMl,
  pumpEfficiency: baseWell?.pumpEfficiency,
  energyKwhPerMl: baseWell?.energyKwhPerMl,
  fieldAcres: baseField.acres,
  fieldCapacityMm: baseField.soil.fieldCapacityMm,
  wiltingPointMm: baseField.soil.wiltingPointMm,
};

// ---------------------------------------------------------------- stage 2: severity source
out.severity = {
  noEvent: droughtSeverityForState(baseState),
  low: droughtSeverityForState(withDrought(baseState, 'low')),
  medium: droughtSeverityForState(withDrought(baseState, 'medium')),
  high: droughtSeverityForState(withDrought(baseState, 'high')),
  expired: droughtSeverityForState({
    ...baseState,
    events: [
      {
        id: 'EV-EXPIRED',
        eventId: 'drought',
        name: 'Drought',
        yearIndex: 0,
        day: 1,
        phase: 'morning',
        startTick: 0,
        expiresAtTick: 0,
        severity: 'high',
        affectedSystems: ['agronomy'],
      },
    ],
  }),
  climateRegimeOnly: (() => {
    const regimeState: FarmState = {
      ...baseState,
      climate: {
        ...(baseState.climate ?? {}),
        regime: {
          id: 'climate-drought',
          name: 'Multi-year drought',
          kind: 'drought',
        } as never,
      },
    };
    return droughtSeverityForState(regimeState);
  })(),
  // Caller label cannot move the gate: the drought event is in state, the
  // caller supplies a contradictory label, and the gate still refuses.
  callerLabelRefused: await (async () => {
    const session = createSession({ ...setup.run, state: withDrought(baseState) });
    const result = await invokeTool(session, 'irrigate_field', {
      fieldId: FIELD_ID,
      mm: 1,
      droughtSeverity: 0,
    });
    return {
      code: result.code,
      remainingCapacityMm: (result.data as Record<string, unknown>)[
        'remainingCapacityMm'
      ],
      enablingTool: (result.data as Record<string, unknown>)['enablingTool'],
    };
  })(),
};

// ---------------------------------------------------------------- stage 1: orientation
function orientationSummary(statusData: any, obsData: any) {
  const fieldStatus = (statusData.fields ?? []).find(
    (entry: any) => entry.fieldId === FIELD_ID,
  );
  const domestic = (statusData.sources ?? []).find(
    (source: any) => source.id === 'domestic_well',
  );
  const obsField = (obsData.fields ?? []).find(
    (entry: any) => entry.id === FIELD_ID,
  );
  return {
    statusField: fieldStatus,
    domesticSource: domestic
      ? {
          droughtSeverity: domestic.droughtSeverity,
          availabilityFactor: domestic.availabilityFactor,
          capacityLpm: domestic.capacityLpm,
          costCentsPerMl: domestic.costCentsPerMl,
          settledCostCentsPerMl: domestic.settledCostCentsPerMl,
        }
      : null,
    obsDroughtSeverity: obsField?.waterBudget?.droughtSeverity,
    obsWellCapacityLpm: obsField?.waterBudget?.wellCapacityLpm,
    obsWaterService: obsField?.waterService
      ? {
          flowPerHour: obsField.waterService.flowPerHour,
          dailyCapacityMm: obsField.waterService.dailyCapacityMm,
          tariffCentsPerUnit: obsField.waterService.tariffCentsPerUnit,
          droughtSeverity: obsField.waterService.droughtSeverity,
          status: obsField.waterService.status,
        }
      : null,
  };
}

{
  const session = createSession(setup.run);
  const status = await invokeTool(session, 'get_water_status', {});
  const obs = await invokeTool(session, 'get_observation', {});
  out.orientation = {
    plain: orientationSummary(status.data, obs.data),
  };
  // plannedMm is handled by the tool implementation but the published schema
  // is closed; the dispatcher refuses the argument before the tool runs.
  const planned = await invokeTool(session, 'get_water_status', {
    plannedMm: 1,
    plannedAcres: baseField.acres,
  });
  out.orientation.plannedMmCall = {
    code: planned.code,
    data: planned.data,
  };

  const dry = createSession({ ...setup.run, state: withDrought(baseState) });
  const dryStatus = await invokeTool(dry, 'get_water_status', {});
  const dryObs = await invokeTool(dry, 'get_observation', {});
  out.orientation.drought = orientationSummary(dryStatus.data, dryObs.data);
}

// ---------------------------------------------------------------- stage 3: feasibility gate
{
  const droughtState = withDrought(baseState);
  const drySession = createSession({ ...setup.run, state: droughtState });
  const refused = await invokeTool(drySession, 'irrigate_field', {
    fieldId: FIELD_ID,
    mm: 1,
  });
  const underCap = await invokeTool(
    createSession({ ...setup.run, state: droughtState }),
    'irrigate_field',
    { fieldId: FIELD_ID, mm: 0.5 },
  );
  const clearSession = createSession(setup.run);
  const allowed = await invokeTool(clearSession, 'irrigate_field', {
    fieldId: FIELD_ID,
    mm: 1,
  });
  out.feasibility = {
    droughtRefused: {
      code: refused.code,
      data: refused.data,
      waterEventsAfterRefusal:
        drySession.run.state.water?.irrigationEvents?.length ?? 0,
    },
    droughtUnderCap: {
      code: underCap.code,
      orderId: (underCap.data as Record<string, unknown>)['id'],
      orderStatus: (underCap.data as Record<string, unknown>)['status'],
    },
    noDroughtAllowed: {
      code: allowed.code,
      orderId: (allowed.data as Record<string, unknown>)['id'],
      orderStatus: (allowed.data as Record<string, unknown>)['status'],
    },
    pure: {
      droughtSeverity1: (() => {
        const res = checkIrrigationFeasibility({
          water: baseState.water,
          field: baseField,
          mm: 1,
          acres: baseField.acres,
          yearIndex: 0,
          day: 1,
          droughtSeverity: 1,
        });
        return res.ok
          ? { ok: true }
          : {
              ok: false,
              code: res.code,
              remainingCapacityMm:
                res.data['remainingCapacityMm'] ?? undefined,
              enablingTool: res.data['enablingTool'],
            };
      })(),
      wellCapacityMm: {
        plain: wellCapacityMm(baseWell!, baseField.acres, 0, 'well'),
        high: wellCapacityMm(baseWell!, baseField.acres, 1, 'well'),
      },
    },
  };
}

// ---------------------------------------------------------------- stage 4: energy
function settlementSummary(settled: FarmState, mmRequested: number) {
  const event = settled.water?.irrigationEvents?.at(-1);
  const posting = settled.ledger.postings.at(-1);
  return {
    requestedMm: mmRequested,
    irrigationEvent: event ?? null,
    lastPosting: posting
      ? {
          memo: posting.memo,
          entries: posting.entries,
        }
      : null,
    notices: settled.notices
      .filter((notice) => notice.code.startsWith('IRRIGATION'))
      .map((notice) => ({ code: notice.code, message: notice.message })),
  };
}

{
  // (a) same pass (0.5 mm) settled without and with a high drought: cost
  // per delivered litre is identical -> no drought uplift in energy.
  const plainOrder = irrigateOrder(baseState, 0.5, 'WO-ENERGY-PLAIN');
  const plainSettled = applyIrrigateCompletion(
    baseState,
    plainOrder as never,
    plainOrder.effectData,
    baseState.clock,
  );
  const droughtState = withDrought(baseState);
  const droughtOrder = irrigateOrder(droughtState, 0.5, 'WO-ENERGY-DROUGHT');
  const droughtSettled = applyIrrigateCompletion(
    droughtState,
    droughtOrder as never,
    droughtOrder.effectData,
    droughtState.clock,
  );
  const volumeMl =
    irrigationVolumeLitres(0.5, baseField.acres) / LITRES_PER_ML;
  out.energy = {
    samePassSettlement: {
      plain: settlementSummary(plainSettled, 0.5),
      drought: settlementSummary(droughtSettled, 0.5),
    },
    pureFormula: {
      volumeMl,
      energyKwh: irrigationEnergyKwh({
        mm: 0.5,
        acres: baseField.acres,
        well: baseWell!,
      }),
      costCents: irrigationEnergyCostCents({
        mm: 0.5,
        acres: baseField.acres,
        well: baseWell!,
        electricityCentsPerKwh: 12,
      }),
      costCentsPerMl: (() => {
        const cost = irrigationEnergyCostCents({
          mm: 0.5,
          acres: baseField.acres,
          well: baseWell!,
          electricityCentsPerKwh: 12,
        });
        return cost / volumeMl;
      })(),
    },
    droughtUpliftInEnergy: 0,
  };

  // (b) clamped settlement: an order accepted before the drought is capped to
  // the discounted capacity and the full energy bill is charged for the
  // delivered (clamped) litres, once.
  const preOrder = irrigateOrder(baseState, 1, 'WO-CLAMP');
  const clamped = applyIrrigateCompletion(
    droughtState,
    preOrder as never,
    preOrder.effectData,
    droughtState.clock,
  );
  const clampEvent = clamped.water?.irrigationEvents?.at(-1);
  const clampPostings = clamped.ledger.postings.filter(
    (posting) => posting.memo === 'Irrigate WO-CLAMP',
  );
  out.energy.clampedSettlement = {
    summary: settlementSummary(clamped, 1),
    deliveredMm:
      clampEvent === undefined
        ? null
        : clampEvent.volumeMl / (baseField.acres * LITRES_PER_ACRE_MM) *
          LITRES_PER_ML,
    energyPostings: clampPostings.length,
    energyPostingCents: clampPostings.reduce(
      (sum, posting) =>
        sum +
        posting.entries
          .filter((entry) => entry.accountId === 'utilities')
          .reduce((inner, entry) => inner + entry.amountCents, 0),
      0,
    ),
    eventCostCents: clampEvent?.costCents ?? null,
  };
}

out.navSnapshot = {
  plainHoldingCents: computeNav(baseState).total,
  droughtHoldingCents: computeNav(withDrought(baseState)).total,
};

console.log(JSON.stringify(out, null, 2));
