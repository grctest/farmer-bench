/**
 * Fixed-seed (seed 1) 365-day season probe for the negotiated-sale lens, using
 * the real engine Night tick for every simulated day (the day-phase ticks are
 * skipped to keep the probe bounded). Plants corn on F-001, requests harvest
 * when the stand matures, and attempts a negotiated sale if a lot is produced.
 *
 * Run from the repository root:
 *   bun prompt_results/agent-sales-readiness-v2/44-negotiated-sale-farmer/probes/probe-season-365-fast.ts
 */
import { createRun, endPhase } from '../../../../src/farmbench/engine/facade.ts';
import {
  createSession,
  invokeTool,
} from '../../../../src/farmbench/runner/dispatcher.ts';
import { clockAtTick } from '../../../../src/farmbench/engine/clock.ts';
import { computeNav } from '../../../../src/farmbench/engine/scoring.ts';
import { accountBalanceCents } from '../../../../src/farmbench/engine/ledger.ts';

type Session = ReturnType<typeof createSession>;
let seq = 0;
async function call(session: Session, name: string, args: unknown) {
  (session as any).roundsUsed = 0;
  seq += 1;
  return invokeTool(session, name, args, `neg-fast-${seq}`);
}
const stateOf = (session: Session) => session.run.state as any;
const nightTick = (session: Session, day: number) => {
  session.run = {
    ...session.run,
    state: {
      ...session.run.state,
      clock: clockAtTick((day - 1) * 4 + 3),
    },
  } as typeof session.run;
  session.run = endPhase(session.run, session.run.systems, session.run.expectedSystems, {
    validate: false,
  });
};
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
let planted = false;
let harvestRequested = false;
let harvested = false;
let negotiated = false;
let crashed: string | null = null;

for (let day = 110; day <= 365; day += 1) {
  if (day % 25 === 0) {
    console.error(`PROGRESS day=${day} clock=${JSON.stringify(stateOf(session).clock)}`);
  }
  try {
    nightTick(session, day);
  } catch (error) {
    crashed = `tick@${day}: ${String(error)}`;
    break;
  }

  if (day === 110) {
    session.run = {
      ...session.run,
      state: {
        ...stateOf(session),
        inventory: [
          ...stateOf(session).inventory,
          {
            id: 'L-NEG-SEED-CORN',
            productId: 'seed-corn',
            quantity: 1340000,
            unit: 'seeds',
            valueCents: 5360000,
            seedLot: {
              lotKey: 'NEG-SEED-1',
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
      seedLotId: 'L-NEG-SEED-CORN',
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
    }
  }

  const cornLots = stateOf(session).inventory.filter(
    (l: any) => l.productId === 'corn' && l.harvestReport !== undefined,
  );
  if (cornLots.length > 0 && !harvested) {
    harvested = true;
    events.push(`harvested@${day}:lot=${cornLots[0].id}:qty=${cornLots[0].quantity}`);
  }

  if (harvested && !negotiated) {
    const lot = cornLots[0];
    const opened = await call(session, 'open_negotiation', {
      profileId: 'neg-buyer-standard',
      subjectKind: 'output',
      subjectId: lot.id,
      fairPriceCents: 1,
    });
    events.push(`open:${opened.code}@${day}`);
    if (opened.code === 'OK') {
      const sid = (opened.data as any).session.id;
      const mark = (opened.data as any).session.markCents;
      const ask = Math.round(mark * 1.05);
      const res = await call(session, 'make_negotiation_offer', {
        sessionId: sid,
        priceCents: ask,
        quantity: 100,
        unit: 'bu',
      });
      events.push(`offer:${res.code}:ask=${ask}:counter=${(res.data as any)?.counterOfferCents ?? '-'}@${day}`);
      if (res.code === 'ACCEPTED') {
        const cashBefore = accountBalanceCents(stateOf(session).ledger, 'cash');
        const settled = await call(session, 'settle_negotiated_sale', {
          sessionId: sid,
          lotId: lot.id,
          quantity: 100,
        });
        const cashAfter = accountBalanceCents(stateOf(session).ledger, 'cash');
        events.push(
          `settle:${settled.code}:revenue=${(settled.data as any)?.revenueCents}:cashDelta=${cashAfter - cashBefore}@${day}`,
        );
        negotiated = settled.code === 'OK';
      }
    }
  }
}

const state = stateOf(session);
console.log(
  'SEASON',
  JSON.stringify(
    {
      crashed,
      events,
      finalDay: state.clock.day,
      cashCents: state.finance.cashCents,
      navTotal: computeNav(state).total,
      harvested,
      negotiated,
      cornLots: state.inventory
        .filter((l: any) => l.productId === 'corn')
        .map((l: any) => ({ id: l.id, quantity: l.quantity, unit: l.unit })),
      workOrders: (state.workOrders ?? []).map((w: any) => ({
        id: w.id,
        kind: w.kind,
        status: w.status,
      })),
    },
    null,
    2,
  ),
);
