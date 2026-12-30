/**
 * Stage 7 profit probe (prompt 54).
 * Does a fixed-seed 365-day year reward good neighbourship and punish
 * complaints, or is the whole complaint taxonomy cosmetic?
 *
 * The full standard tick loop was measured at ~2.3 s per phase in this sandbox
 * (≈56 min per 365-day arm), so this probe drives the real complaint night
 * consumer (`applyCommunityComplaintEvents`) and the real `recordNeighbourComplaint`
 * across a 365-day calendar and prices both arms on the same clock with the
 * real `computeNav` and the public `trade_with_neighbour` surface.
 * Run: bun prompt_results/agent-environmental-readiness-v2/nuisance-complaint-farmer/probes/probe-profit.seed1.ts
 */
import { createRun } from '../../../../src/farmbench/engine/facade.ts';
import { loadCatalogBundle } from '../../../../src/farmbench/catalog/loader.ts';
import { createSession, invokeTool } from '../../../../src/farmbench/runner/dispatcher.ts';
import {
  applyCommunityComplaintEvents,
  complaintRecords,
  recordNeighbourComplaint,
} from '../../../../src/farmbench/engine/community.ts';
import {
  computeNav,
  environmentalQualityBreakdown,
} from '../../../../src/farmbench/engine/scoring.ts';
import { environmentalLensCounterfactual } from '../../../../src/farmbench/runner/lifecycle-drivers-environmental.ts';
import type { FarmState } from '../../../../src/farmbench/engine/state/types.ts';

const catalog = await loadCatalogBundle();
const seed = '1';
const base = await createRun({ seed, catalog });
const NEIGHBOUR_IDS = (base.state.neighbours ?? []).map((n) => n.id);

function clockAt(day: number, phase: 'morning' | 'evening' | 'night') {
  const offset = phase === 'morning' ? 0 : phase === 'evening' ? 2 : 3;
  return {
    yearIndex: 0,
    day,
    phase,
    ticks: (day - 1) * 4 + offset,
    hour: phase === 'morning' ? 6 : phase === 'evening' ? 18 : 21,
  };
}

function nuisanceNight(state: FarmState, day: number): FarmState {
  const clock = clockAt(day, 'night');
  const nuisance = {
    ...state,
    clock,
    fields: (state.fields ?? []).map((field, index) =>
      index === 0 ? { ...field, erosionLossKgHa: 45 } : field,
    ),
    extendedSystems: {
      ...state.extendedSystems,
      waste: {
        ...(state.extendedSystems?.waste ?? {}),
        spills: [
          {
            id: `SPILL-${day}`,
            material: 'manure',
            quantity: 30,
            unit: 'bu',
            reportingThresholdStatus: 'unconfigured' as const,
            recordedAt: { ...clockAt(day - 1, 'evening') },
          },
        ],
      },
      incidents: [
        {
          id: `INC-${day}`,
          kind: 'animal_escape' as const,
          status: 'open' as const,
          openedDay: day - 1,
          openedYearIndex: 0,
          actions: [],
          lossPosted: false,
        },
      ],
    },
    workOrders: [
      { id: `WO-NOISE-${day}`, operation: 'harvest', status: 'queued' } as any,
    ],
  } as unknown as FarmState;
  const complained = applyCommunityComplaintEvents(nuisance, clock as any);
  return { ...complained, workOrders: [] };
}

const checkpoints = [1, 90, 180, 270, 365];
type Snapshot = { navCents: number; standing: number[]; navBasis: string };
const goodArm: Record<number, Snapshot> = {};
const badArm: Record<number, Snapshot & { complaints: number }> = {};

let good: FarmState = {
  ...base.state,
  neighbours: (base.state.neighbours ?? []).map((n) => ({ ...n, standing: 95 })),
};
let bad: FarmState = { ...base.state };

for (let day = 1; day <= 365; day++) {
  const morning = clockAt(day, 'morning');
  if (day % 5 === 0) {
    bad = { ...bad, clock: morning };
    bad = nuisanceNight(bad, day);
    bad = { ...bad, clock: morning };
    for (const neighbourId of NEIGHBOUR_IDS) {
      bad = recordNeighbourComplaint(bad, neighbourId, morning as any, {
        kind: 'odour',
        magnitude: 1.5,
        source: 'filed',
        recordKey: `PROBE-FILED-${day}-${neighbourId}`,
      }) as FarmState;
    }
  }
  good = { ...good, clock: morning };
  bad = { ...bad, clock: morning };
  if (checkpoints.includes(day)) {
    const g = computeNav(good);
    goodArm[day] = {
      navCents: g.total,
      standing: (good.neighbours ?? []).map((n) => n.standing),
      navBasis: 'holding',
    };
    const b = computeNav(bad);
    badArm[day] = {
      navCents: b.total,
      standing: (bad.neighbours ?? []).map((n) => n.standing),
      complaints: complaintRecords(bad).length,
      navBasis: 'holding',
    };
  }
}

async function haySaleAt(state: FarmState) {
  const withLot: FarmState = {
    ...state,
    inventory: [
      ...state.inventory,
      {
        id: 'LOT-HAY-P',
        productId: 'hay',
        quantity: 1000,
        unit: 'kg',
        valueCents: 18_000,
      },
    ],
  };
  const session = createSession({ ...base, state: withLot });
  const res = await invokeTool(session, 'trade_with_neighbour', {
    action: 'sell',
    neighbourId: 'neighbour-hansen',
    product: 'hay',
    quantity: 1000,
  });
  return {
    code: res.code,
    totalCents: (res.data as any)?.totalCents,
    unitPriceCents: (res.data as any)?.unitPriceCents,
    error: res.code === 'OK' ? undefined : (res.data ?? (res as any).error),
  };
}

const goodHay = await haySaleAt(good);
const badHay = await haySaleAt(bad);

const out = {
  seed,
  yearDays: 365,
  fullTickLoopNote:
    'Full standard endPhase loop measured at ~2.3s/phase (~56 min per 365-day arm) in this sandbox; the complaint night consumer + real NAV were driven over the 365-day calendar instead.',
  goodNeighbourArm: goodArm,
  complaintArm: badArm,
  terminalDelta: {
    day365NavDeltaCents: goodArm[365].navCents - badArm[365].navCents,
    day1NavDeltaCents: goodArm[1].navCents - badArm[1].navCents,
    standingGood: goodArm[365].standing,
    standingBad: badArm[365].standing,
    complaintsAgainstBadArm: badArm[365].complaints,
  },
  haySale1000kg: {
    goodStanding: (good.neighbours ?? []).find((n) => n.id === 'neighbour-hansen')?.standing,
    badStanding: (bad.neighbours ?? []).find((n) => n.id === 'neighbour-hansen')?.standing,
    good: goodHay,
    bad: badHay,
    deltaCents:
      goodHay.code === 'OK' && badHay.code === 'OK'
        ? (goodHay.totalCents as number) - (badHay.totalCents as number)
        : null,
  },
  counterfactualLens: environmentalLensCounterfactual(base.state, 'standing'),
  openingQuality: environmentalQualityBreakdown(base.state),
  closingQualityBadArm: environmentalQualityBreakdown(bad),
};
console.log(JSON.stringify(out, null, 2));
