/**
 * Fixed-seed (seed 1) 365-day dispatcher season for the spot-sale anti-mint
 * lens. Starts at day 110 (corn planting window), plants one corn field,
 * waits for maturity, harvests, and sells the lot through sell_spot while
 * reconciling cash against the engine quote minus tool-layer friction.
 *
 * Run from the repository root:
 *   bun prompt_results/agent-sales-readiness-v2/29-spot-sale-anti-mint-farmer/run/probe-season.ts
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
  return invokeTool(session, name, args, `mint-season-${seq}`);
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
const saleRows: any[] = [];
let planted = false;
let harvestRequested = false;
let harvested = false;
let salesDone = 0;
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
      crop: 'corn',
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
  if (cornLots.length > 0 && !harvested) {
    harvested = true;
    events.push(`harvested@${day}:lot=${cornLots[0].id}:qty=${cornLots[0].quantity}`);
  }

  const inEvening = stateOf(session).clock.phase === 'evening';

  if (harvested && inEvening && salesDone === 0 && cornLots.length > 0) {
    const lot = cornLots[0];
    if (lot.quantity > 10) {
      // 1) First attempt a caller price injection; it must be refused.
      const forge = await call(session, 'sell_spot', {
        crop: 'corn',
        lotId: lot.id,
        quantity: 10,
        priceCents: 99999,
      });
      events.push(`forge:${forge.code}:${forge.data?.rejectionCode ?? ''}@${day}`);

      // 2) Then a clean sale at the engine quote.
      const cashBefore = stateOf(session).finance.cashCents;
      const invBefore = lot.quantity;
      const qty = Math.floor(lot.quantity / 2);
      const res = await call(session, 'sell_spot', {
        crop: 'corn',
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
          quoteTimesPaid:
            res.data?.effectivePriceCentsPerUnit * res.data?.paidQuantity,
        });
      } else {
        events.push(`sale-fail:${res.code}@${day}`);
      }
    }
  }

  if (day === 365) {
    const obs: any = (await call(session, 'get_observation', {})).data;
    events.push(
      `final-obs-sales-keys:${obs?.sales === undefined ? 'none' : Object.keys(obs.sales).sort().join(',')}`,
    );
  }
}

const state = stateOf(session);
const nav = computeNav(state);
console.log(
  'SEASON',
  JSON.stringify({
    crashed,
    events,
    sales: saleRows,
    finalDay: state.clock.day,
    dayOfYear: state.clock.day,
    cashCents: state.finance.cashCents,
    navKeys: Object.keys(nav).sort(),
    nav,
    cornLotsRemaining: state.inventory
      .filter((l: any) => l.productId === 'corn')
      .map((l: any) => ({ id: l.id, quantity: l.quantity })),
    buyerStandingAfter:
      state.reputation?.counterparties?.elevator ?? null,
    ledgerSaleCount: (state.ledger.postings ?? []).filter((e: any) =>
      String(e.memo).startsWith('Spot sale'),
    ).length,
    ledgerPostings: (state.ledger.postings ?? [])
      .filter((e: any) => String(e.memo).startsWith('Spot sale'))
      .map((e: any) => ({
        memo: e.memo,
        amountCents: e.amountCents,
        lines: e.lines ?? e.entries ?? null,
      })),
  }),
);
