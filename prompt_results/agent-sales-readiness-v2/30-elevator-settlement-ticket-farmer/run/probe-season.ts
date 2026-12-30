/**
 * Fixed-seed (seed 1) 365-day dispatcher season for the elevator settlement
 * ticket lens. Starts at day 110, plants corn on F-001, ticks the full season,
 * tries to harvest, haul to the elevator and settle through settle_elevator.
 *
 * Run from the repository root:
 *   bun prompt_results/agent-sales-readiness-v2/30-elevator-settlement-ticket-farmer/run/probe-season.ts
 */
import { createRun, endPhase } from '../../../../src/farmbench/engine/facade.ts';
import {
  createSession,
  invokeTool,
} from '../../../../src/farmbench/runner/dispatcher.ts';
import { clockAtTick } from '../../../../src/farmbench/engine/clock.ts';
import { computeNav } from '../../../../src/farmbench/engine/scoring.ts';

type Session = ReturnType<typeof createSession>;
let seq = 0;
async function call(session: Session, name: string, args: unknown) {
  (session as any).roundsUsed = 0;
  seq += 1;
  return invokeTool(session, name, args, `elev-season-${seq}`);
}
const tick = (session: Session) => {
  session.run = endPhase(
    session.run,
    session.run.systems,
    session.run.expectedSystems,
    { validate: false },
  );
};
const stateOf = (session: Session) => session.run.state as any;

function zoneStands(session: Session): any[] {
  const field = stateOf(session).fields.find((f: any) => f.id === 'F-001');
  return (field?.zones ?? [])
    .map((zone: any) => zone.cropStand)
    .filter((stand: any) => stand !== undefined && stand !== null);
}

const run = await createRun({
  seed: '1',
  spatial: { cellM: 10, gridEnabled: false, zonesEnabled: false },
});
const session = createSession(run);
session.run = {
  ...session.run,
  state: { ...session.run.state, clock: clockAtTick((110 - 1) * 4) },
} as typeof session.run;

const events: string[] = [];
const hauls: any[] = [];
const settlements: any[] = [];
let planted = false;
let harvestRequested = false;
let harvestActivated = false;
let haulRequested = false;
let haulWoId: string | null = null;
let settled = false;
let crashed: string | null = null;

for (let day = 110; day <= 365; day += 1) {
  if (day % 50 === 0) {
    console.error(`PROGRESS day=${day} clock=${JSON.stringify(stateOf(session).clock)}`);
  }
  while (stateOf(session).clock.day !== day) {
    if (stateOf(session).clock.day > day) break;
    try {
      tick(session);
    } catch (error) {
      crashed = `tick@${day}: ${String(error)}`;
      break;
    }
  }
  if (crashed !== null) break;

  if (day === 110) {
    session.run = {
      ...session.run,
      state: {
        ...stateOf(session),
        inventory: [
          ...stateOf(session).inventory,
          {
            id: 'L-ELEV-SEED-CORN',
            productId: 'seed-corn',
            quantity: 1340000,
            unit: 'seeds',
            valueCents: 5360000,
            seedLot: {
              lotKey: 'ELEV-SEED-1',
              purity: 0.99,
              traitLicensed: true,
              certified: true,
            },
          },
        ],
      },
    } as typeof session.run;
    await call(session, 'configure_machine', {
      machineId: 'row_crop_tractor_150',
      attachmentId: 'planter_8row',
    });
    const p = await call(session, 'plant_field', {
      field_id: 'F-001',
      crop: 'corn',
      seed_units: 1340000,
      seedLotId: 'L-ELEV-SEED-CORN',
      frostOverride: true,
      machine_id: 'row_crop_tractor_150',
      operator: 'W-owner',
    });
    planted = p.code === 'OK' || p.code === 'QUEUED';
    events.push(`plant:${p.code}@${day}`);
  }

  if (planted && !harvestRequested) {
    const stands = zoneStands(session);
    if (stands.length > 0 && stands.some((s: any) => s.stage === 'mature')) {
      await call(session, 'configure_machine', {
        machineId: 'combine_class7',
        attachmentId: 'corn_header_8row',
      });
      const h = await call(session, 'harvest_field', {
        field_id: 'F-001',
        machine_id: 'combine_class7',
        operator: 'W-owner',
        frostOverride: true,
      });
      harvestRequested = h.code === 'OK' || h.code === 'QUEUED';
      events.push(`harvest:${h.code}@${day}`);
      if (h.code === 'QUEUED') {
        const woId = h.data?.workOrderId ?? h.data?.id;
        if (typeof woId === 'string') {
          const act = await call(session, 'activate_work_order', {
            workOrderId: woId,
            machineId: 'combine_class7',
            operatorId: 'W-owner',
          });
          harvestActivated = act.code === 'OK' || act.code === 'QUEUED';
          events.push(`harvest-activate:${act.code}@${day}`);
        }
      }
    } else if (day % 40 === 0 && stands.length > 0) {
      events.push(
        `growth@${day}:stage=${stands[0].stage},gdd=${Math.round(stands[0].gddAccrued ?? 0)}/${stands[0].gddTarget}`,
      );
    }
  }

  const cornLots = stateOf(session).inventory.filter(
    (l: any) => l.productId === 'corn' && l.harvestReport !== undefined,
  );

  if (cornLots.length > 0 && !haulRequested) {
    const lot = cornLots[0];
    const bushels = Math.min(800, lot.quantity);
    events.push(`harvested@${day}:lot=${lot.id}:qty=${lot.quantity}`);
    const sched = await call(session, 'schedule_delivery', {
      dest: 'elevator',
      bushels,
    });
    events.push(`delivery-booking:${sched.code}@${day}`);
    const haul = await call(session, 'haul_load', {
      fieldId: 'F-001',
      lotId: lot.id,
      bushels,
      dest: 'elevator',
      machineId: 'grain_truck_25t',
      operatorId: 'W-owner',
    });
    haulRequested = chainOk(haul.code) || haul.code === 'QUEUED';
    haulWoId = haul.data?.workOrderId ?? haul.data?.id ?? null;
    hauls.push({
      day,
      code: haul.code,
      workOrderId: haulWoId,
      activationCode: haul.data?.activationCode,
      freightCents: haul.data?.freightCents,
    });
    events.push(`haul:${haul.code}@${day}:wo=${haulWoId}:act=${haul.data?.activationCode ?? ''}`);
  }

  const receipt =
    haulWoId === null
      ? undefined
      : stateOf(session).inventory.find(
          (l: any) => l.id === `L-${haulWoId}-ELEV`,
        );
  if (receipt !== undefined && !settled) {
    events.push(`receipt@${day}:lot=${receipt.id}:qty=${receipt.quantity}`);
    const cashBefore = stateOf(session).finance.cashCents;
    const res = await call(session, 'settle_elevator', { lotId: receipt.id });
    const cashAfter = stateOf(session).finance.cashCents;
    settled = res.code === 'OK';
    settlements.push({
      day,
      code: res.code,
      ticketId: res.data?.ticketId,
      grade: res.data?.grade,
      ticketGradeDiscountCents: res.data?.gradeDiscountCents,
      inspectionDefect: res.data?.inspectionDefect ?? null,
      cashDelta: cashAfter - cashBefore,
      settlementCents: res.data?.settlementCents,
      ticketLines: res.data?.ticketLines,
      reconciles: cashAfter - cashBefore === res.data?.settlementCents,
    });
    events.push(`settle:${res.code}@${day}:cents=${res.data?.settlementCents ?? ''}`);
  }

  if (day === 365) {
    const obs: any = (await call(session, 'get_observation', {})).data;
    events.push(
      `final-obs-sales-keys:${obs?.sales === undefined ? 'none' : Object.keys(obs.sales).sort().join(',')}`,
    );
  }
}

function chainOk(code: string): boolean {
  return code === 'OK' || code === 'QUEUED' || code === 'ACTIVATED';
}

const state = stateOf(session);
const nav = computeNav(state);
console.log(
  'SEASON',
  JSON.stringify({
    crashed,
    events,
    hauls,
    settlements,
    finalDay: state.clock.day,
    cashCents: state.finance.cashCents,
    navTotal: (nav as any).total ?? null,
    cornLotsRemaining: state.inventory
      .filter((l: any) => l.productId === 'corn')
      .map((l: any) => ({
        id: l.id,
        quantity: l.quantity,
        storage: l.storageStructureId,
        harvestReport: l.harvestReport !== undefined,
      })),
    elevatorSettlements: (state.elevator?.settlements ?? []).map((s: any) => ({
      ticketId: s.ticketId,
      lotId: s.lotId,
      netCents: s.netCents,
      appliedGrade: s.appliedGrade,
    })),
    buyerStandingAfter: state.reputation?.counterparties?.elevator ?? null,
    haulWorkOrders: state.workOrders
      .filter((w: any) => w.operation === 'haul')
      .map((w: any) => ({
        id: w.id,
        status: w.status,
        progressPct: w.progressPct,
        effect: w.effectData,
      })),
    harvestWorkOrders: state.workOrders
      .filter((w: any) => w.operation === 'harvest')
      .map((w: any) => ({
        id: w.id,
        status: w.status,
        progressPct: w.progressPct,
      })),
  }),
);
