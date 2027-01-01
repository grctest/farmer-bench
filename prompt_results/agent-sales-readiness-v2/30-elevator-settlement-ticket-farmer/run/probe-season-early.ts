/**
 * Fixed-seed (seed 1) season probe for the elevator ticket on the
 * frost-pocket opening field.
 *
 * The seed-1 opening field `F-001` carries the `low-frost-pocket` microclimate
 * (2026-12-30), so full-season `corn` (1425 GDD) cannot mature before the
 * first killing freeze. This probe plants the frost-pocket-appropriate
 * `corn_early` hybrid at day 100, repairs the degraded combine when needed,
 * harvests the stand, hauls the lot to the elevator and settles it.
 *
 * Run from the repository root:
 *   bun prompt_results/agent-sales-readiness-v2/30-elevator-settlement-ticket-farmer/run/probe-season-early.ts
 */
import { createRun, endPhase } from '../../../../src/farmbench/engine/facade.ts';
import {
  createSession,
  invokeTool,
} from '../../../../src/farmbench/runner/dispatcher.ts';
import { clockAtTick } from '../../../../src/farmbench/engine/clock.ts';

type Session = ReturnType<typeof createSession>;
let seq = 0;
async function call(session: Session, name: string, args: unknown) {
  (session as any).roundsUsed = 0;
  seq += 1;
  return invokeTool(session, name, args, `elev-season-early-${seq}`);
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
  state: { ...session.run.state, clock: clockAtTick((100 - 1) * 4) },
} as typeof session.run;

const events: string[] = [];
let planted = false;
let harvestRequested = false;
let repaired = false;
let hauled = false;
let haulRequested = false;
let haulWoId: string | null = null;
let settled = false;
let settleAttempts = 0;
let crashed: string | null = null;

for (let day = 100; day <= 260; day += 1) {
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

  if (day === 100) {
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
    const plant = await call(session, 'plant_field', {
      field_id: 'F-001',
      crop: 'corn_early',
      seed_units: 1340000,
      seedLotId: 'L-ELEV-SEED-CORN',
      frostOverride: true,
      machine_id: 'row_crop_tractor_150',
      operator: 'W-owner',
    });
    planted = plant.code === 'OK' || plant.code === 'QUEUED';
    events.push(`plant:${plant.code}@${day}`);
  }

  if (planted && !harvestRequested) {
    const stands = zoneStands(session);
    const mature = stands.some((stand: any) => stand.stage === 'mature');
    const combine = stateOf(session).machinery.machines.find(
      (machine: any) => machine.machineId === 'combine_class7',
    );
    const combineBlocked =
      combine !== undefined &&
      (combine.condition < 40 ||
        combine.outOfService === true ||
        combine.readyTick > stateOf(session).clock.ticks);
    if (mature && combineBlocked && !repaired) {
      const repair = await call(session, 'repair_machine', {
        machineId: 'combine_class7',
        conditionGain: 40,
      });
      repaired = true;
      events.push(`repair-combine:${repair.code}@${day}`);
    } else if (mature && !combineBlocked) {
      events.push(
        `mature@${day}:gdd=${Math.round(stands[0].gddAccrued ?? 0)}/${stands[0].gddTarget}`,
      );
      await call(session, 'configure_machine', {
        machineId: 'combine_class7',
        attachmentId: 'corn_header_8row',
      });
      const harvest = await call(session, 'harvest_field', {
        field_id: 'F-001',
        machine_id: 'combine_class7',
        operator: 'W-owner',
        frostOverride: true,
      });
      harvestRequested = harvest.code === 'OK' || harvest.code === 'QUEUED';
      events.push(`harvest:${harvest.code}@${day}`);
      if (harvest.code === 'QUEUED') {
        const woId = (harvest.data as any)?.workOrderId ?? (harvest.data as any)?.id;
        if (typeof woId === 'string') {
          const activated = await call(session, 'activate_work_order', {
            workOrderId: woId,
            machineId: 'combine_class7',
            operatorId: 'W-owner',
          });
          events.push(`harvest-activate:${activated.code}@${day}`);
        }
      }
    }
  }

  const cornLots = stateOf(session).inventory.filter(
    (lot: any) =>
      lot.productId === 'corn_early' && lot.harvestReport !== undefined,
  );
  if (cornLots.length > 0 && !hauled) {
    const lot = cornLots[0];
    const truck = stateOf(session).machinery.machines.find(
      (machine: any) => machine.machineId === 'grain_truck_25t',
    );
    const truckBlocked =
      truck !== undefined &&
      (truck.condition < 40 ||
        truck.outOfService === true ||
        truck.readyTick > stateOf(session).clock.ticks);
    if (truckBlocked) {
      const repair = await call(session, 'repair_machine', {
        machineId: 'grain_truck_25t',
        conditionGain: 40,
      });
      events.push(`repair-truck:${repair.code}@${day}`);
    } else {
      const bushels = Math.min(800, lot.quantity);
      if (!haulRequested) {
        events.push(
          `harvested@${day}:lot=${lot.id}:qty=${Math.round(lot.quantity)}`,
        );
        const schedule = await call(session, 'schedule_delivery', {
          dest: 'elevator',
          bushels,
        });
        events.push(`delivery-booking:${schedule.code}@${day}`);
        const haul = await call(session, 'haul_load', {
          fieldId: 'F-001',
          lotId: lot.id,
          bushels,
          dest: 'elevator',
          machineId: 'grain_truck_25t',
          operatorId: 'W-owner',
        });
        haulWoId = (haul.data as any)?.workOrderId ?? null;
        hauled = haul.code === 'OK' || haul.code === 'QUEUED';
        haulRequested = hauled;
        events.push(`haul:${haul.code}@${day}:wo=${haulWoId}`);
      }
    }
  }

  const receipt =
    haulWoId === null
      ? undefined
      : stateOf(session).inventory.find(
          (lot: any) => lot.id === `L-${haulWoId}-ELEV`,
        );
  if (receipt !== undefined && !settled && settleAttempts === 0) {
    settleAttempts += 1;
    const cashBefore = stateOf(session).finance.cashCents;
    const result = await call(session, 'settle_elevator', {
      lotId: receipt.id,
    });
    const cashAfter = stateOf(session).finance.cashCents;
    settled = result.code === 'OK';
    events.push(
      `settle:${result.code}@${day}:cents=${(result.data as any)?.settlementCents ?? ''}`,
    );
    if (result.code !== 'OK') {
      events.push(
        `settle-rejected:moisture=${receipt.moisturePct},grade=${receipt.grade},qty=${receipt.quantity},reason=${JSON.stringify((result.data as any)?.reason ?? result.data).slice(0, 160)}`,
      );
    }
    events.push(
      `reconciles:${cashAfter - cashBefore === (result.data as any)?.settlementCents}`,
    );
  }
}

const state = stateOf(session);
console.log(
  'SEASON_EARLY',
  JSON.stringify({
    crashed,
    events,
    finalDay: state.clock.day,
    cashCents: state.finance.cashCents,
    cornLotsRemaining: state.inventory
      .filter((lot: any) => lot.productId === 'corn_early')
      .map((lot: any) => ({ id: lot.id, quantity: lot.quantity })),
    elevatorSettlements: (state.elevator?.settlements ?? []).map(
      (entry: any) => ({
        ticketId: entry.ticketId,
        lotId: entry.lotId,
        netCents: entry.netCents,
        appliedGrade: entry.appliedGrade,
      }),
    ),
    buyerStandingAfter: state.reputation?.counterparties?.elevator ?? null,
  }),
);
