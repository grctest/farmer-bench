/**
 * Fixed-seed (seed 1) season probe for the frost-pocket opening field.
 *
 * The field-microclimate fix gives the seed-1 opening field the
 * `low-frost-pocket` profile, so full-season corn cannot reach maturity before
 * the first killing freeze. This probe plants the frost-pocket-appropriate
 * `corn_early` hybrid at its planting-window opening (April 10, day 100),
 * harvests the resulting lot and settles a spot sale, reconciling cash against
 * the engine quote minus friction.
 *
 * Run from the repository root:
 *   bun prompt_results/agent-sales-readiness-v2/29-spot-sale-anti-mint-farmer/run/probe-season-early.ts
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
  return invokeTool(session, name, args, `mint-season-early-${seq}`);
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
const saleRows: any[] = [];
let planted = false;
let harvestRequested = false;
let harvested = false;
let repairedCombineDay: number | null = null;
let salesDone = 0;
let crashed: string | null = null;

for (let day = 100; day <= 240; day += 1) {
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
            id: 'L-ANTIMINT-SEED-CORN',
            productId: 'seed-corn',
            quantity: 1340000,
            unit: 'seeds',
            valueCents: 5360000,
            seedLot: {
              lotKey: 'ANTIMINT-SEED-1',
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
      crop: 'corn_early',
      seed_units: 1340000,
      seedLotId: 'L-ANTIMINT-SEED-CORN',
      frostOverride: true,
      machine_id: 'row_crop_tractor_150',
      operator: 'W-owner',
    });
    planted = p.code === 'OK' || p.code === 'QUEUED';
    events.push(`plant:${p.code}@${day}`);
  }

  if (planted && !harvestRequested) {
    const stands = zoneStands(session);
    const combine = stateOf(session).machinery.machines.find(
      (m: any) => m.machineId === 'combine_class7',
    );
    const combineGrounded =
      combine !== undefined &&
      (combine.condition < 40 ||
        combine.outOfService === true ||
        combine.readyTick > stateOf(session).clock.ticks);
    if (
      stands.length > 0 &&
      stands.some((s: any) => s.stage === 'mature') &&
      combineGrounded &&
      repairedCombineDay === null
    ) {
      const repair = await call(session, 'repair_machine', {
        machineId: 'combine_class7',
        conditionGain: 40,
      });
      events.push(`repair-combine:${repair.code}@${day}`);
      repairedCombineDay = day;
    } else if (
      stands.length > 0 &&
      stands.some((s: any) => s.stage === 'mature') &&
      !combineGrounded
    ) {
      events.push(
        `mature@${day}:gdd=${Math.round(stands[0].gddAccrued ?? 0)}/${stands[0].gddTarget}`,
      );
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
          events.push(`harvest-activate:${act.code}@${day}`);
        }
      }
    }
  }

  const cornLots = stateOf(session).inventory.filter(
    (l: any) => l.productId === 'corn_early' && l.harvestReport !== undefined,
  );
  if (cornLots.length > 0 && !harvested) {
    harvested = true;
    events.push(
      `harvested@${day}:lot=${cornLots[0].id}:qty=${Math.round(cornLots[0].quantity)}`,
    );
  }

  const inEvening = stateOf(session).clock.phase === 'evening';

  if (harvested && inEvening && salesDone === 0 && cornLots.length > 0) {
    const lot = cornLots[0];
    if (lot.quantity > 10) {
      const forge = await call(session, 'sell_spot', {
        crop: 'corn_early',
        lotId: lot.id,
        quantity: 10,
        priceCents: 99999,
      });
      events.push(`forge:${forge.code}:${forge.data?.rejectionCode ?? ''}@${day}`);

      const cashBefore = stateOf(session).finance.cashCents;
      const invBefore = lot.quantity;
      const qty = Math.floor(lot.quantity / 2);
      const res = await call(session, 'sell_spot', {
        crop: 'corn_early',
        lotId: lot.id,
        quantity: qty,
      });
      if (res.code === 'OK') {
        salesDone += 1;
        const cashDelta = stateOf(session).finance.cashCents - cashBefore;
        saleRows.push({
          day,
          lotId: lot.id,
          quantity: qty,
          paidQuantity: res.data?.paidQuantity,
          priceCentsPerUnit: res.data?.priceCentsPerUnit,
          effectivePriceCentsPerUnit: res.data?.effectivePriceCentsPerUnit,
          grossRevenueCents: res.data?.grossRevenueCents,
          dryingFeeCents: res.data?.dryingFeeCents,
          revenueCents: res.data?.revenueCents,
          frictionCents: res.data?.frictionCents,
          netRevenueCents: res.data?.netRevenueCents,
          cashDelta,
          reconciles:
            cashDelta === res.data?.netRevenueCents &&
            res.data?.netRevenueCents ===
              res.data?.revenueCents - res.data?.frictionCents,
          inventoryDelta:
            invBefore -
            (stateOf(session).inventory.find((l: any) => l.id === lot.id)
              ?.quantity ?? 0),
        });
      } else {
        events.push(`sale-fail:${res.code}@${day}`);
      }
    }
  }

  if (day === 240) {
    const obs: any = (await call(session, 'get_observation', {})).data;
    events.push(
      `final-obs-sales-keys:${obs?.sales === undefined ? 'none' : Object.keys(obs.sales).sort().join(',')}`,
    );
  }
}

const state = stateOf(session);
const nav = computeNav(state);
console.log(
  'SEASON_EARLY',
  JSON.stringify({
    crashed,
    events,
    sales: saleRows,
    finalDay: state.clock.day,
    cashCents: state.finance.cashCents,
    navTotal: nav.total,
    cornLotsRemaining: state.inventory
      .filter((l: any) => l.productId === 'corn_early')
      .map((l: any) => ({ id: l.id, quantity: Math.round(l.quantity) })),
    buyerStandingAfter:
      state.reputation?.counterparties?.elevator ?? null,
  }),
);
