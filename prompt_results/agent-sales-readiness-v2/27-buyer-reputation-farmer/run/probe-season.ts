/**
 * Fixed-seed (seed 1) 365-day dispatcher season for the buyer-reputation lens.
 *
 * Starts at day 110 (corn's planting window) and runs to day 365 through real
 * phase ticks on the public tool surface: plants one corn field, lets the
 * planting work order complete, waits for the field's zone crop stand to reach
 * `mature`, harvests, splits the crop across evening spot sales so the elevator
 * reputation climbs, then signs, delivers and settles a forward and a
 * deferred-pay contract with the same buyer.
 *
 * Documented preconditions:
 *   - the clock starts at day 110 (planting window);
 *   - one seed-corn inventory lot is injected at day 110.
 *   - the remaining days run through real phase ticks.
 *
 * Run from the repository root:
 *   bun prompt_results/agent-sales-readiness-v2/27-buyer-reputation-farmer/run/probe-season.ts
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
  return invokeTool(session, name, args, `season-${seq}`);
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

function obsSummary(session: Session, observation: any) {
  const sales = observation?.sales;
  return {
    day: stateOf(session).clock.day,
    phase: stateOf(session).clock.phase,
    salesKeys: sales === undefined ? [] : Object.keys(sales).sort(),
    buyerStandingPresent:
      sales?.buyerStanding !== undefined && sales.buyerStanding !== null,
    contractsPresent:
      sales?.contracts !== undefined && sales.contracts !== null,
    salesChars: sales === undefined ? 0 : JSON.stringify(sales).length,
  };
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
const obsRows: any[] = [];
let planted = false;
let harvestRequested = false;
let harvested = false;
let forwardSigned = false;
let deferredSigned = false;
let salesDone = 0;
let crashed: string | null = null;

const day110Obs = await call(session, 'get_observation', {});
obsRows.push(obsSummary(session, day110Obs.data));

for (let day = 110; day <= 365; day += 1) {
  if (day % 25 === 0) {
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
            id: 'L-SEASON-SEED-CORN',
            productId: 'seed-corn',
            quantity: 1340000,
            unit: 'seeds',
            valueCents: 5360000,
            seedLot: {
              lotKey: 'SEASON-SEED-1',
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
      seedLotId: 'L-SEASON-SEED-CORN',
      frostOverride: true,
      machine_id: 'row_crop_tractor_150',
      operator: 'W-owner',
    });
    planted = p.code === 'OK' || p.code === 'QUEUED';
    events.push(`plant:${p.code}@${day}`);
  }

  // Harvest as soon as a zone stand is mature (and after the plant WO finished).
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
        events.push(`harvest-queued:${woId ?? 'no-id'}`);
        if (typeof woId === 'string') {
          const act = await call(session, 'activate_work_order', {
            workOrderId: woId,
            machineId: 'combine_class7',
            operatorId: 'W-owner',
          });
          events.push(`harvest-activate:${act.code}@${day}`);
        }
      }
    } else if (day % 25 === 0 && stands.length > 0) {
      events.push(
        `growth@${day}:stage=${stands[0].stage},gdd=${Math.round(stands[0].gddAccrued ?? 0)}/${stands[0].gddTarget}`,
      );
    }
  }

  // A harvested corn lot means the harvest work order completed.
  const cornLots = stateOf(session).inventory.filter(
    (l: any) => l.productId === 'corn' && l.harvestReport !== undefined,
  );
  if (cornLots.length > 0 && !harvested) {
    harvested = true;
    events.push(`harvested@${day}:lot=${cornLots[0].id}`);
  }

  const inEvening = stateOf(session).clock.phase === 'evening';

  if (harvested && !forwardSigned && inEvening) {
    const signed = await call(session, 'sign_marketing_contract', {
      crop: 'corn',
      buyer: 'spot_elevator',
      qty: 500,
      deliveryDay: Math.min(365, day + 3),
      deliverySlot: 'morning',
      type: 'forward',
    });
    forwardSigned = signed.code === 'OK';
    events.push(`forward-sign:${signed.code}@${day}`);
  }

  if (harvested && !deferredSigned && inEvening) {
    const signed = await call(session, 'sign_marketing_contract', {
      crop: 'corn',
      buyer: 'spot_elevator',
      qty: 500,
      deliveryDay: Math.min(365, day + 5),
      deliverySlot: 'morning',
      type: 'deferred_pay',
      paymentDay: Math.min(365, day + 15),
    });
    deferredSigned = signed.code === 'OK';
    events.push(`deferred-sign:${signed.code}@${day}`);
  }

  if (harvested && inEvening && salesDone < 4 && cornLots.length > 0) {
    const lot = cornLots[0];
    if (lot.quantity > 800) {
      const repBefore = (await call(session, 'get_reputation', {
        counterpartyId: 'elevator',
      })).data;
      const cashBefore = stateOf(session).finance.cashCents;
      const qty = Math.floor(lot.quantity / 5);
      const res = await call(session, 'sell_spot', {
        crop: 'corn',
        lotId: lot.id,
        quantity: qty,
      });
      const repAfter = (await call(session, 'get_reputation', {
        counterpartyId: 'elevator',
      })).data;
      if (res.code === 'OK') {
        salesDone += 1;
        saleRows.push({
          day,
          qty,
          quote: res.data?.priceCentsPerUnit,
          effective: res.data?.effectivePriceCentsPerUnit,
          paidQuantity: res.data?.paidQuantity,
          revenueCents: res.data?.revenueCents,
          cashDelta: stateOf(session).finance.cashCents - cashBefore,
          repBefore: repBefore?.score,
          repAfter: repAfter?.score,
        });
      } else {
        events.push(`spot-fail:${res.code}@${day}`);
      }
    }
  }

  if (day === 250 || day === 300 || day === 365) {
    const obs = await call(session, 'get_observation', {});
    obsRows.push(obsSummary(session, obs.data));
  }
}

const state = stateOf(session);
const finalRep = (await call(session, 'get_reputation', {
  counterpartyId: 'elevator',
})).data;
const finalMarketStanding = (await call(session, 'get_market_standing', {}))
  .data;
const contracts = state.market?.contracts ?? [];
const forward = contracts.find((c: any) => c.type === 'forward') ?? null;
const deferred = contracts.find((c: any) => c.type === 'deferred_pay') ?? null;
console.log(
  'SEASON',
  JSON.stringify({
    crashed,
    events,
    sales: saleRows,
    forward: forward === null
      ? null
      : {
          status: forward.status,
          quantity: forward.quantity,
          deliveredQuantity: forward.deliveredQuantity,
          settlementCents: forward.settlementCents,
          shortfallQuantity: forward.shortfallQuantity,
        },
    deferred: deferred === null
      ? null
      : {
          status: deferred.status,
          receivableCents: deferred.receivableCents,
          settlementCents: deferred.settlementCents,
        },
    finalDay: state.clock.day,
    cashCents: state.finance.cashCents,
    navCents: computeNav(state).navCents ?? null,
    finalReputation: finalRep,
    finalMarketStanding,
    finalDefaults: state.extendedSystems?.marketSalePaths?.defaults ?? 0,
    finalBlacklist:
      state.extendedSystems?.marketSalePaths?.blacklistedBuyers ?? [],
    observationSamples: obsRows,
  }),
);
