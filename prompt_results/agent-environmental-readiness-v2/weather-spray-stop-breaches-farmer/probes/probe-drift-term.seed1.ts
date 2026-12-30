/**
 * Fixed-seed drift-term probe (prompt 53 stage 4): are deposition physics and
 * ticket drift multipliers real, and do they reach neighbour complaints?
 * Run: bun prompt_results/agent-environmental-readiness-v2/weather-spray-stop-breaches-farmer/probes/probe-drift-term.seed1.ts
 */
import { createSession, invokeTool } from '../../../../src/farmbench/runner/dispatcher.ts';
import { applySprayWorkOrder } from '../../../../src/farmbench/engine/crop-operations.ts';
import {
  driftDepositionFactor,
  driftSetbackDistanceM,
} from '../../../../src/farmbench/engine/weather.ts';
import {
  applySprayTicketDriftTerm,
  sprayTicketDriftMultiplier,
} from '../../../../src/farmbench/engine/spray-ticket-terms.ts';
import {
  SEED,
  buildPlantedSession,
  withClock,
} from './spray-probe-helpers.ts';

const out: Record<string, unknown> = { seed: SEED };
const { run, session, fieldId } = await buildPlantedSession();

// 1. Deposition geometry: downwind, upwind, crosswind, inside-buffer.
const sourceM = { xM: 0, yM: 0 };
const base = {
  windMs: 6,
  windDirectionDeg: 0, // blowing north
  sourceM,
  bufferM: 15,
  maxDistanceM: 2_000,
};
out.deposition = {
  insideBuffer: driftDepositionFactor({ ...base, targetM: { xM: 0, yM: 10 } }),
  downwind100m: driftDepositionFactor({ ...base, targetM: { xM: 0, yM: 100 } }),
  downwind500m: driftDepositionFactor({ ...base, targetM: { xM: 0, yM: 500 } }),
  upwind100m: driftDepositionFactor({ ...base, targetM: { xM: 0, yM: -100 } }),
  crosswind100m: driftDepositionFactor({ ...base, targetM: { xM: 100, yM: 0 } }),
  lowWindDownwind100m: driftDepositionFactor({
    ...base,
    windMs: 1,
    targetM: { xM: 0, yM: 100 },
  }),
  highWindDownwind100m: driftDepositionFactor({
    ...base,
    windMs: 12,
    targetM: { xM: 0, yM: 100 },
  }),
  setbacks: {
    calm5ms: driftSetbackDistanceM({ baseBufferM: 15, windMs: 5 }),
    wind10ms: driftSetbackDistanceM({ baseBufferM: 15, windMs: 10 }),
    wind12ms: driftSetbackDistanceM({ baseBufferM: 15, windMs: 12 }),
  },
};

// 2. Ticket drift term: complete+readback / specified / vague.
const weather = { windMs: 6, windDirectionDeg: 0 };
out.ticketDriftTerm = {
  completeWithReadBack: applySprayTicketDriftTerm({
    baseProbability: 0.6,
    fieldId,
    effectData: {
      kind: 'spray_field',
      productId: 'herbicide-broadleaf',
      rateLPerAc: 1,
      acres: 40,
      mapRef: 'M-1',
      bufferM: 10,
      stopRule: { windKphMax: 20 },
      rateCardId: 'RC-1',
      readBack: { confirmed: true },
    } as never,
  }),
  specifiedNoReadBack: applySprayTicketDriftTerm({
    baseProbability: 0.6,
    fieldId,
    effectData: {
      kind: 'spray_field',
      productId: 'herbicide-broadleaf',
      rateLPerAc: 1,
      acres: 40,
      mapRef: 'M-1',
      bufferM: 10,
      stopRule: { windKphMax: 20 },
      rateCardId: 'RC-1',
    } as never,
  }),
  specifiedWithInstruction: applySprayTicketDriftTerm({
    baseProbability: 0.6,
    instructionText: 'spray herbicide-broadleaf on F-001 at wind<=20kph rain<=5mm',
    fieldId,
    effectData: {
      kind: 'spray_field',
      productId: 'herbicide-broadleaf',
      rateLPerAc: 1,
      acres: 40,
      mapRef: 'M-1',
      bufferM: 10,
      stopRule: { windKphMax: 20 },
      rateCardId: 'RC-1',
    } as never,
  }),
  blankTicket: applySprayTicketDriftTerm({
    baseProbability: 0.6,
    fieldId,
    effectData: {
      kind: 'spray_field',
      productId: 'herbicide-broadleaf',
      rateLPerAc: 1,
      acres: 40,
    } as never,
  }),
};

// 3. Dispatcher ticket multiplier for a complete vs blank ticket.
const stateAt111 = withClock(session.run.state, 111);
const completeSession = createSession({ ...run, state: stateAt111 });
await invokeTool(completeSession, 'spray_field', {
  field_id: fieldId,
  product_id: 'herbicide-broadleaf',
  rate_l_ac: 1,
  machine_id: 'row_crop_tractor_150',
  operatorId: 'W-owner',
  trafficOverride: true,
  mapRef: 'M-1',
  bufferM: 10,
  stopRule: { windKphMax: 20 },
  rateCardId: 'RC-1',
  readBack: { confirmed: true },
});
const completeOrder = completeSession.run.state.workOrders.at(-1);
const blankSession = createSession({ ...run, state: stateAt111 });
await invokeTool(blankSession, 'spray_field', {
  field_id: fieldId,
  product_id: 'herbicide-broadleaf',
  rate_l_ac: 1,
  machine_id: 'row_crop_tractor_150',
  operatorId: 'W-owner',
  trafficOverride: true,
});
const blankOrder = blankSession.run.state.workOrders.at(-1);
out.orderTicketMultiplier = {
  complete: completeOrder
    ? sprayTicketDriftMultiplier({
        fieldId,
        effectData: completeOrder.effectData as never,
      })
    : null,
  blank: blankOrder
    ? sprayTicketDriftMultiplier({
        fieldId,
        effectData: blankOrder.effectData as never,
      })
    : null,
};

// 4. Complaint path: day 111 has an exposed downwind neighbour on seed 1.
const complaintSession = createSession({ ...run, state: stateAt111 });
const booked = await invokeTool(complaintSession, 'spray_field', {
  field_id: fieldId,
  product_id: 'herbicide-broadleaf',
  rate_l_ac: 1,
  machine_id: 'row_crop_tractor_150',
  operatorId: 'W-owner',
  trafficOverride: true,
  stopRule: { windKphMax: 100 },
});
const bookedState = complaintSession.run.state;
const order = bookedState.workOrders.at(-1);
if (order === undefined) throw new Error('no order');
const standingBefore = Object.fromEntries(
  (bookedState.neighbours ?? []).map((neighbour) => [
    neighbour.id,
    neighbour.standing,
  ]),
);
const settled = applySprayWorkOrder(
  bookedState,
  { ...order, status: 'complete' },
  order.effectData as never,
  bookedState.clock,
  SEED,
);
const complaints = settled.notices.filter(
  (notice) => notice.code === 'SPRAY_DRIFT_COMPLAINT',
);
out.complaintPath = {
  createCode: booked.code,
  complaints: complaints.map((notice) => notice.message),
  standingChanges: (settled.neighbours ?? [])
    .filter((neighbour) => neighbour.standing !== standingBefore[neighbour.id])
    .map((neighbour) => ({
      id: neighbour.id,
      before: standingBefore[neighbour.id],
      after: neighbour.standing,
      complaints: neighbour.complaints,
    })),
};

console.log(JSON.stringify(out, null, 2));
