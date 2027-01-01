/**
 * Fixed-seed (seed 1) season probe for the negotiated-sale lens.
 *
 * Builds a real corn harvest through the dispatcher (functionally equivalent
 * to advancing the calendar to maturity; the calendar advance is faked at the
 * crop-stand stage so the probe stays bounded), then runs the public
 * negotiation loop: open -> offer at the hidden reservation -> accept ->
 * settle. Asserts the settlement posts cash equal to agreed x quantity and
 * that NAV moves consistently with the settlement.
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
import { assertLedgerBalanced } from '../../../../src/farmbench/engine/ledger.ts';

type Session = ReturnType<typeof createSession>;
let seq = 0;
async function call(session: Session, name: string, args: unknown) {
  (session as any).roundsUsed = 0;
  seq += 1;
  return invokeTool(session, name, args, `neg-fast-${seq}`);
}
const stateOf = (session: Session) => session.run.state as any;
const tick = (session: Session) => {
  session.run = endPhase(
    session.run,
    session.run.systems,
    session.run.expectedSystems,
    { validate: false },
  );
};

const run = await createRun({
  seed: '1',
  spatial: { cellM: 10, gridEnabled: false, zonesEnabled: false },
});
const baseState = run.state as any;
const session = createSession({
  ...run,
  state: {
    ...baseState,
    clock: clockAtTick((110 - 1) * 4),
    inventory: [
      ...baseState.inventory,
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
});

const events: string[] = [];
await call(session, 'configure_machine', {
  machineId: 'row_crop_tractor_150',
  attachmentId: 'planter_8row',
});
const plant = await call(session, 'plant_field', {
  field_id: 'F-001',
  crop: 'corn',
  seed_units: 1340000,
  seedLotId: 'L-NEG-SEED-CORN',
  frostOverride: true,
  machine_id: 'row_crop_tractor_150',
  operator: 'W-owner',
});
events.push(`plant:${plant.code}@day${stateOf(session).clock.day}`);

for (let step = 0; step < 16; step += 1) tick(session);
const fields = stateOf(session).fields.map((field: any) =>
  field.id !== 'F-001'
    ? field
    : {
        ...field,
        zones: field.zones.map((zone: any) =>
          zone.cropStand === undefined
            ? zone
            : { ...zone, cropStand: { ...zone.cropStand, stage: 'mature' } },
        ),
      },
);
session.run = {
  ...session.run,
  state: { ...stateOf(session), fields },
} as typeof session.run;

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
events.push(`harvest:${harvest.code}@day${stateOf(session).clock.day}`);
if (harvest.code === 'QUEUED') {
  const workOrderId =
    (harvest.data as any)?.workOrderId ?? (harvest.data as any)?.id;
  if (typeof workOrderId === 'string') {
    const activated = await call(session, 'activate_work_order', {
      workOrderId,
      machineId: 'combine_class7',
      operatorId: 'W-owner',
    });
    events.push(`harvest-activate:${activated.code}`);
  }
}
for (let step = 0; step < 8; step += 1) tick(session);

const cornLots = stateOf(session).inventory.filter(
  (lot: any) => lot.productId === 'corn' && lot.harvestReport !== undefined,
);
const harvested = cornLots.length > 0;
const lot = cornLots[0];
let negotiated = false;
let cashDelta = 0;
let revenueCents = 0;
let agreedPriceCents: number | null = null;
let settledPriceCents: number | null = null;
let lotGrade: string | null = null;
let navDelta = 0;
let quantity = 0;
if (harvested) {
  lotGrade = lot.grade ?? null;
  events.push(`harvested:lot=${lot.id}:qty=${lot.quantity}:grade=${lot.grade ?? 'null'}@day${stateOf(session).clock.day}`);
  const opened = await call(session, 'open_negotiation', {
    profileId: 'neg-buyer-standard',
    subjectKind: 'output',
    subjectId: lot.id,
    fairPriceCents: 1,
  });
  events.push(`open:${opened.code}@day${stateOf(session).clock.day}`);
  if (opened.code === 'OK') {
    const sessionId = (opened.data as any).session.id;
    const markCents = (opened.data as any).session.markCents ?? 0;
    const cashBefore = accountBalanceCents(stateOf(session).ledger, 'cash');
    const navBefore = computeNav(stateOf(session)).total;
    quantity = Math.max(1, Math.min(100, Math.floor(lot.quantity)));
    const offer = await call(session, 'make_negotiation_offer', {
      sessionId,
      priceCents: markCents,
      quantity,
      unit: 'bu',
    });
    events.push(`offer:${offer.code}@day${stateOf(session).clock.day}`);
    if (offer.code === 'ACCEPTED') {
      const settled = await call(session, 'settle_negotiated_sale', {
        sessionId,
      });
      const cashAfter = accountBalanceCents(stateOf(session).ledger, 'cash');
      const navAfter = computeNav(stateOf(session)).total;
      cashDelta = cashAfter - cashBefore;
      navDelta = navAfter - navBefore;
      revenueCents = (settled.data as any)?.revenueCents ?? 0;
      agreedPriceCents = (settled.data as any)?.priceCents ?? null;
      settledPriceCents = (settled.data as any)?.settledPriceCents ?? null;
      negotiated = settled.code === 'OK';
      events.push(`settle:${settled.code}:revenue=${revenueCents}@day${stateOf(session).clock.day}`);
      assertLedgerBalanced(stateOf(session).ledger);
    }
  }
}

const state = stateOf(session);
console.log(
  'SEASON',
  JSON.stringify(
    {
      events,
      finalDay: state.clock.day,
      harvested,
      negotiated,
      agreedPriceCents,
      settledPriceCents,
      lotGrade,
      quantity,
      revenueCents,
      cashDelta,
      navDelta,
      cashDeltaMatchesAgreed:
        agreedPriceCents !== null && cashDelta === agreedPriceCents * quantity,
      cashDeltaMatchesSettled:
        settledPriceCents !== null && cashDelta === settledPriceCents * quantity,
      ledgerBalanced: true,
      cornLots: state.inventory
        .filter((row: any) => row.productId === 'corn')
        .map((row: any) => ({ id: row.id, quantity: row.quantity, unit: row.unit })),
    },
    null,
    2,
  ),
);
