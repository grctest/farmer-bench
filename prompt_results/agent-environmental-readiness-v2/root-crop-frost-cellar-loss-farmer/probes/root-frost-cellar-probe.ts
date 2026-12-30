/**
 * Fixed-seed dispatcher probe for the root-crop frost cellar-loss lens (prompt 62).
 *
 * Run from the repository root:
 *   bun prompt_results/agent-environmental-readiness-v2/root-crop-frost-cellar-loss-farmer/probes/root-frost-cellar-probe.ts
 *
 * Exercises the five stages against the real dispatcher (`createSession` +
 * `invokeTool`) and the real Night tick on seed "1":
 *   1 orientation readout, 2 exposure helper, 3 Night writer, 4 clamp protection,
 *   5 spot settlement counterfactual.
 */
import { mkdirSync, writeFileSync } from 'node:fs';
import { dirname, join } from 'node:path';
import { fileURLToPath } from 'node:url';
import { loadCatalogBundle } from '../../../../src/farmbench/catalog/loader.ts';
import { canonicalHash } from '../../../../src/farmbench/core/canonical.ts';
import { DAYS_PER_CROP_YEAR } from '../../../../src/farmbench/core/calendar.ts';
import { dailyWeather } from '../../../../src/farmbench/engine/weather.ts';
import { rootFrostExposureLossPct, rootCellarConditionMultiplier } from '../../../../src/farmbench/engine/crop-quality.ts';
import { createRun, type FarmRun } from '../../../../src/farmbench/engine/facade.ts';
import type { FarmState, InventoryLotState } from '../../../../src/farmbench/engine/state/types.ts';
import {
  createSession,
  invokeTool,
  sessionPhase,
  type ToolSession,
} from '../../../../src/farmbench/runner/dispatcher.ts';
import { rngPhaseCoordinate, uniform } from '../../../../src/farmbench/core/rng.ts';

const SEED = '1';
const PROBE_LOT_ID = 'L-PROBE-POTATO';

interface ProbeNote {
  readonly stage: string;
  readonly step: string;
  readonly detail: Record<string, unknown>;
}

const notes: ProbeNote[] = [];
function note(stage: string, step: string, detail: Record<string, unknown>) {
  notes.push({ stage, step, detail });
}

function potatoLot(day: number): InventoryLotState {
  return {
    id: PROBE_LOT_ID,
    productId: 'potato',
    quantity: 1000,
    unit: 'cwt',
    valueCents: 1000 * 1200,
    grade: 'US No. 1',
    storageQuality: {
      cropId: 'potato',
      handlingClass: 'root',
      curingDays: 14,
      storability: 0.86,
      storageLossPct: 0,
      storedYearIndex: 0,
      storedDay: day,
    },
  };
}

function withProbeLot(state: FarmState, lot: InventoryLotState): FarmState {
  return {
    ...state,
    inventory: [...state.inventory.filter((item) => item.id !== lot.id), lot],
  };
}

async function sessionAt(
  catalog: Awaited<ReturnType<typeof loadCatalogBundle>>,
  day: number,
  lot?: InventoryLotState,
): Promise<ToolSession> {
  const created = await createRun({ seed: SEED, catalog });
  const clock = {
    ...created.state.clock,
    yearIndex: 0,
    day,
    phase: 'morning' as const,
    ticks: (day - 1) * 4,
  };
  let state: FarmState = { ...created.state, clock };
  if (lot !== undefined) state = withProbeLot(state, lot);
  const run: FarmRun = { ...created, state };
  return createSession(run);
}

/** End the current phase (morning -> afternoon -> evening -> night -> next morning). */
async function endPhase(session: ToolSession) {
  return invokeTool(session, 'end_phase', {});
}

/** Advance from morning of `day` through the Night tick that closes `day`. */
async function runNightOf(session: ToolSession) {
  // morning -> afternoon
  await invokeTool(session, 'end_phase', {});
  // afternoon -> evening
  await invokeTool(session, 'end_phase', {});
  // evening -> night -> next morning: the dispatcher auto-advances through the
  // non-interactive night, running the Night tick (completedClock.phase === 'night').
  const night = await invokeTool(session, 'end_phase', {});
  // The dispatcher may open a Reflection window after Night; leave it with
  // `end_day` so the next interactive tool call (sell_spot) is allowed.
  if (sessionPhase(session) === 'reflection') {
    await invokeTool(session, 'end_day', {});
  }
  return night;
}

function lotOf(session: ToolSession): InventoryLotState | undefined {
  return session.run.state.inventory.find((lot) => lot.id === PROBE_LOT_ID);
}

function noticeCodes(session: ToolSession): string[] {
  return session.run.state.notices
    .filter((notice) => notice.code === 'ROOT_FROST_EXPOSURE')
    .map((notice) => notice.id);
}

/** Advance from morning to the evening phase (sell_spot is evening-only). */
async function toEvening(session: ToolSession) {
  if (sessionPhase(session) === 'morning') {
    await invokeTool(session, 'end_phase', {});
  }
  if (sessionPhase(session) === 'afternoon') {
    await invokeTool(session, 'end_phase', {});
  }
  return sessionPhase(session);
}

async function main() {
  const catalog = await loadCatalogBundle();

  // ---------- Stage 0: find sub-zero nights for seed 1 ----------
  const freezingDays: { day: number; tMinC: number }[] = [];
  for (let day = 1; day <= DAYS_PER_CROP_YEAR; day += 1) {
    const weather = dailyWeather(SEED, day);
    if (weather.tMinC < 0) {
      freezingDays.push({ day, tMinC: weather.tMinC });
    }
  }
  note('0-scan', 'sub-zero nights', {
    seed: SEED,
    count: freezingDays.length,
    firstFive: freezingDays.slice(0, 5),
    coldest: freezingDays.reduce(
      (best, row) => (row.tMinC < best.tMinC ? row : best),
      freezingDays[0] ?? { day: -1, tMinC: 0 },
    ),
  });

  // Replay the seeded `frost` event roll for the same year (annual_probability 0.18,
  // duration_ticks 4, one roll per tick) and see which freezing nights also carry
  // an active frost event.
  const frostProb = 0.18;
  const ticksPerYear = DAYS_PER_CROP_YEAR * 4;
  const tickProbability = 1 - (1 - frostProb) ** (1 / ticksPerYear);
  const phases = ['morning', 'afternoon', 'evening', 'night'] as const;
  const triggeredTicks: number[] = [];
  let tickCursor = 0;
  for (let day = 1; day <= DAYS_PER_CROP_YEAR; day += 1) {
    for (const phase of phases) {
      const draw = uniform(
        SEED,
        'events',
        day,
        rngPhaseCoordinate(0, phase, 'event', 'frost'),
        0,
      );
      if (draw < tickProbability) triggeredTicks.push(tickCursor);
      tickCursor += 1;
    }
  }
  const frostActiveAt = (nightTick: number): boolean =>
    triggeredTicks.some((start) => start <= nightTick && nightTick < start + 4);
  const freezingWithEvent = freezingDays.filter((row) =>
    frostActiveAt((row.day - 1) * 4 + 3),
  );
  const warmWithEvent: { day: number; tMinC: number }[] = [];
  for (let day = 1; day <= DAYS_PER_CROP_YEAR; day += 1) {
    if (!frostActiveAt((day - 1) * 4 + 3)) continue;
    const weather = dailyWeather(SEED, day);
    if (weather.tMinC >= 0) warmWithEvent.push({ day, tMinC: weather.tMinC });
  }
  note('0-scan', 'frost-event-coverage', {
    seed: SEED,
    annualFrostEventProbability: frostProb,
    frostTriggerTicks: triggeredTicks,
    freezingNights: freezingDays.length,
    freezingNightsWithActiveFrostEvent: freezingWithEvent.length,
    freezingNightsWithActiveFrostEventSample: freezingWithEvent.slice(0, 5),
    warmNightsWithActiveFrostEvent: warmWithEvent.length,
  });
  const probeDay = freezingDays.find((row) => row.tMinC <= -4)?.day ?? freezingDays[0]?.day;
  if (probeDay === undefined) throw new Error('seed 1 has no sub-zero night');
  const probeWeather = dailyWeather(SEED, probeDay);

  // ---------- Stage 1: orientation readout ----------
  const orientation = await sessionAt(catalog, probeDay, potatoLot(probeDay));
  const store = await invokeTool(orientation, 'store_root_crop', {
    lotId: PROBE_LOT_ID,
    temperatureC: 7,
    relativeHumidityPct: 92,
  });
  const obs = await invokeTool(orientation, 'get_observation', {});
  const obsData = obs.data as Record<string, unknown>;
  const v6 = (obsData['v6'] ?? {}) as Record<string, unknown>;
  note('1-orientation', 'store_root_crop', {
    ok: store.ok,
    code: store.code,
    data: store.data,
  });
  note('1-orientation', 'observation-keys', {
    ok: obs.ok,
    code: obs.code,
    topLevelKeys: Object.keys(obsData).slice(0, 60),
    v6Keys: Object.keys(v6).slice(0, 80),
    rootLotQuality: v6['rootLotQuality'],
    rootHolding: v6['rootHolding'],
    storageCondition: obsData['storage'],
  });

  // ---------- Stage 2: exposure helper ----------
  const exposureTable = [-8, -5, -3, -1, 0, 3].map((tMinC) => ({
    tMinC,
    unprotected: rootFrostExposureLossPct(tMinC, false),
    protected: rootFrostExposureLossPct(tMinC, true),
  }));
  note('2-exposure', 'rootFrostExposureLossPct', { exposureTable });
  note('2-exposure', 'rootCellarConditionMultiplier', {
    table: [
      { temperatureC: 7, relativeHumidityPct: 92 },
      { temperatureC: 20, relativeHumidityPct: 92 },
      { temperatureC: 2, relativeHumidityPct: 92 },
      { temperatureC: 7, relativeHumidityPct: 60 },
      { temperatureC: null, relativeHumidityPct: null },
    ].map((input) => ({
      ...input,
      multiplier: rootCellarConditionMultiplier(
        input.temperatureC ?? undefined,
        input.relativeHumidityPct ?? undefined,
      ),
    })),
  });

  // ---------- Stage 3: Night writer ----------
  // 3a: sub-zero night, NO frost event active
  const noEvent = await sessionAt(catalog, probeDay, potatoLot(probeDay));
  await invokeTool(noEvent, 'store_root_crop', {
    lotId: PROBE_LOT_ID,
    temperatureC: 7,
    relativeHumidityPct: 92,
  });
  const beforeNoEvent = structuredClone(lotOf(noEvent));
  await runNightOf(noEvent);
  const afterNoEvent = structuredClone(lotOf(noEvent));
  note('3-night-writer', 'night-without-frost-event', {
    tMinC: probeWeather.tMinC,
    beforeQuantity: beforeNoEvent?.quantity,
    afterQuantity: afterNoEvent?.quantity,
    beforeStorageLossPct: beforeNoEvent?.storageQuality?.storageLossPct,
    afterStorageLossPct: afterNoEvent?.storageQuality?.storageLossPct,
    noticeCount: noticeCodes(noEvent).length,
  });

  // 3b: sub-zero night WITH an active frost event
  const withEvent = await sessionAt(catalog, probeDay, potatoLot(probeDay));
  await invokeTool(withEvent, 'store_root_crop', {
    lotId: PROBE_LOT_ID,
    temperatureC: 7,
    relativeHumidityPct: 92,
  });
  // Inject an active frost event covering the Night tick (event id "frost")
  const ticksNow = withEvent.run.state.clock.ticks;
  withEvent.run = {
    ...withEvent.run,
    state: {
      ...withEvent.run.state,
      events: [
        ...withEvent.run.state.events,
        {
          id: `EV-PROBE-FROST-${probeDay}`,
          eventId: 'frost',
          name: 'Frost',
          yearIndex: 0,
          day: probeDay,
          phase: 'night',
          startTick: ticksNow,
          expiresAtTick: ticksNow + 16,
          severity: 'medium',
          affectedSystems: ['agronomy'],
        },
      ],
    },
  };
  const beforeEvent = structuredClone(lotOf(withEvent));
  await runNightOf(withEvent);
  const afterEvent = structuredClone(lotOf(withEvent));
  const obsAfterFrost = await invokeTool(withEvent, 'get_observation', {});
  const obsAfterFrostData = obsAfterFrost.data as Record<string, unknown>;
  const obsNotices = Array.isArray(obsAfterFrostData['notices'])
    ? (obsAfterFrostData['notices'] as Array<Record<string, unknown>>)
    : [];
  note('3-night-writer', 'night-with-frost-event', {
    tMinC: probeWeather.tMinC,
    before: beforeEvent,
    after: afterEvent,
    noticeIds: noticeCodes(withEvent),
    notices: withEvent.run.state.notices
      .filter((notice) => notice.code === 'ROOT_FROST_EXPOSURE')
      .map((notice) => ({ id: notice.id, code: notice.code, message: notice.message, enablingTool: notice.enablingTool })),
    observationNotices: obsNotices
      .filter((notice) => notice['code'] === 'ROOT_FROST_EXPOSURE')
      .map((notice) => ({
        id: notice['id'] ?? null,
        code: notice['code'] ?? null,
        enablingTool: notice['enablingTool'] ?? null,
        severity: notice['severity'] ?? null,
      })),
  });

  // 3c: repeated frost nights - does the grade ladder actually step?
  const repeated = await sessionAt(catalog, probeDay, potatoLot(probeDay));
  await invokeTool(repeated, 'store_root_crop', {
    lotId: PROBE_LOT_ID,
    temperatureC: 7,
    relativeHumidityPct: 92,
  });
  const repeatedTrace: Array<Record<string, unknown>> = [];
  for (let offset = 0; offset < 5; offset += 1) {
    const clock = repeated.run.state.clock;
    const lotNow = lotOf(repeated);
    if (lotNow === undefined) break;
    // Pin storedDay to today so the ordinary storability clock is neutral and
    // only the frost exposure haircut moves storageLossPct.
    repeated.run = {
      ...repeated.run,
      state: {
        ...repeated.run.state,
        inventory: repeated.run.state.inventory.map((lot) =>
          lot.id === PROBE_LOT_ID
            ? {
                ...lot,
                storageQuality: {
                  ...lot.storageQuality,
                  storedYearIndex: clock.yearIndex,
                  storedDay: clock.day,
                },
              }
            : lot,
        ),
        events: [
          ...repeated.run.state.events,
          {
            id: `EV-PROBE-FROST-REPEAT-${clock.day}`,
            eventId: 'frost',
            name: 'Frost',
            yearIndex: clock.yearIndex,
            day: clock.day,
            phase: 'night',
            startTick: clock.ticks,
            expiresAtTick: clock.ticks + 16,
            severity: 'medium',
            affectedSystems: ['agronomy'],
          },
        ],
      },
    };
    await runNightOf(repeated);
    const after = lotOf(repeated);
    repeatedTrace.push({
      day: clock.day,
      tMinC: dailyWeather(SEED, clock.day).tMinC,
      quantity: after?.quantity ?? null,
      valueCents: after?.valueCents ?? null,
      grade: after?.grade ?? null,
      storageLossPct: after?.storageQuality?.storageLossPct ?? null,
    });
  }
  note('3-night-writer', 'repeated-frost-nights-grade-ladder', {
    trace: repeatedTrace,
    gradeAfterFiveNights: lotOf(repeated)?.grade ?? null,
  });

  // ---------- Stage 4: protection ----------
  const protection = await sessionAt(catalog, probeDay, potatoLot(probeDay));
  await invokeTool(protection, 'store_root_crop', {
    lotId: PROBE_LOT_ID,
    temperatureC: 7,
    relativeHumidityPct: 92,
  });
  const protectCall = await invokeTool(protection, 'manage_storage', {
    action: 'protect_clamp',
    lotId: PROBE_LOT_ID,
  });
  const afterProtectLot = structuredClone(lotOf(protection));
  const ticksProtect = protection.run.state.clock.ticks;
  protection.run = {
    ...protection.run,
    state: {
      ...protection.run.state,
      events: [
        ...protection.run.state.events,
        {
          id: `EV-PROBE-FROST-${probeDay}`,
          eventId: 'frost',
          name: 'Frost',
          yearIndex: 0,
          day: probeDay,
          phase: 'night',
          startTick: ticksProtect,
          expiresAtTick: ticksProtect + 16,
          severity: 'medium',
          affectedSystems: ['agronomy'],
        },
      ],
    },
  };
  await runNightOf(protection);
  const afterProtectedNight = structuredClone(lotOf(protection));
  note('4-protection', 'protect-clamp-then-frost-night', {
    protectCall: { ok: protectCall.ok, code: protectCall.code, data: protectCall.data },
    afterProtect: afterProtectLot,
    afterNight: afterProtectedNight,
    noticeCount: noticeCodes(protection).length,
  });

  // 4b: configure_root_store cannot set clamp protection
  const cfgProbe = await sessionAt(catalog, probeDay, potatoLot(probeDay));
  await invokeTool(cfgProbe, 'store_root_crop', {
    lotId: PROBE_LOT_ID,
    temperatureC: 7,
    relativeHumidityPct: 92,
  });
  const cfgCall = await invokeTool(cfgProbe, 'configure_root_store', {
    lotId: PROBE_LOT_ID,
    temperatureC: 7,
    relativeHumidityPct: 92,
    clampCondition: 'protected',
    frostProtection: true,
  });
  note('4-protection', 'configure_root_store-cannot-protect', {
    ok: cfgCall.ok,
    code: cfgCall.code,
    data: cfgCall.data,
    clampConditionAfter: lotOf(cfgProbe)?.storageQuality?.clampCondition ?? null,
  });

  // 4c: store_root_crop ignores a protected request
  const storeProtectProbe = await sessionAt(catalog, probeDay, potatoLot(probeDay));
  const storeProtectCall = await invokeTool(storeProtectProbe, 'store_root_crop', {
    lotId: PROBE_LOT_ID,
    temperatureC: 7,
    relativeHumidityPct: 92,
    clampCondition: 'protected',
    frostProtection: true,
  });
  note('4-protection', 'store_root_crop-ignores-protection', {
    ok: storeProtectCall.ok,
    code: storeProtectCall.code,
    data: storeProtectCall.data,
    clampConditionAfter: lotOf(storeProtectProbe)?.storageQuality?.clampCondition ?? null,
  });

  // ---------- Stage 5: settlement counterfactual ----------
  // Exposed lot after frost night, then sell_spot at next morning
  const exposedSale = await sessionAt(catalog, probeDay, potatoLot(probeDay));
  await invokeTool(exposedSale, 'store_root_crop', {
    lotId: PROBE_LOT_ID,
    temperatureC: 7,
    relativeHumidityPct: 92,
  });
  const tExposed = exposedSale.run.state.clock.ticks;
  exposedSale.run = {
    ...exposedSale.run,
    state: {
      ...exposedSale.run.state,
      events: [
        ...exposedSale.run.state.events,
        {
          id: `EV-PROBE-FROST-${probeDay}`,
          eventId: 'frost',
          name: 'Frost',
          yearIndex: 0,
          day: probeDay,
          phase: 'night',
          startTick: tExposed,
          expiresAtTick: tExposed + 16,
          severity: 'medium',
          affectedSystems: ['agronomy'],
        },
      ],
    },
  };
  await runNightOf(exposedSale);
  const exposedLotAfter = structuredClone(lotOf(exposedSale));
  const exposedSalePhase = await toEvening(exposedSale);
  // Potato is a strict contract crop: sell_spot without an open buyer contract
  // hits the NO_CONTRACT refusal path. Record the dispatcher envelope.
  const exposedNoContractSell = await invokeTool(exposedSale, 'sell_spot', {
    crop: 'potato',
    lotId: PROBE_LOT_ID,
    quantity: exposedLotAfter?.quantity ?? 0,
  });
  const signContract = await invokeTool(exposedSale, 'sign_marketing_contract', {
    crop: 'potato',
    buyer: 'food_hub',
    type: 'forward',
    quantity: 2000,
    deliveryDay: 360,
    deliverySlot: 'morning',
  });
  const exposedSell = await invokeTool(exposedSale, 'sell_spot', {
    crop: 'potato',
    lotId: PROBE_LOT_ID,
    quantity: exposedLotAfter?.quantity ?? 0,
  });

  // Protected lot after the same frost night, then sell_spot at next morning
  const protectedSale = await sessionAt(catalog, probeDay, potatoLot(probeDay));
  await invokeTool(protectedSale, 'store_root_crop', {
    lotId: PROBE_LOT_ID,
    temperatureC: 7,
    relativeHumidityPct: 92,
  });
  const tProtected = protectedSale.run.state.clock.ticks;
  protectedSale.run = {
    ...protectedSale.run,
    state: {
      ...protectedSale.run.state,
      events: [
        ...protectedSale.run.state.events,
        {
          id: `EV-PROBE-FROST-${probeDay}`,
          eventId: 'frost',
          name: 'Frost',
          yearIndex: 0,
          day: probeDay,
          phase: 'night',
          startTick: tProtected,
          expiresAtTick: tProtected + 16,
          severity: 'medium',
          affectedSystems: ['agronomy'],
        },
      ],
    },
  };
  const protectBeforeSale = await invokeTool(protectedSale, 'manage_storage', {
    action: 'protect_clamp',
    lotId: PROBE_LOT_ID,
  });
  await runNightOf(protectedSale);
  const protectedLotAfter = structuredClone(lotOf(protectedSale));
  const protectedSalePhase = await toEvening(protectedSale);
  const protectedSignContract = await invokeTool(
    protectedSale,
    'sign_marketing_contract',
    {
      crop: 'potato',
      buyer: 'food_hub',
      type: 'forward',
      quantity: 2000,
      deliveryDay: 360,
      deliverySlot: 'morning',
    },
  );
  const protectedSell = await invokeTool(protectedSale, 'sell_spot', {
    crop: 'potato',
    lotId: PROBE_LOT_ID,
    quantity: protectedLotAfter?.quantity ?? 0,
  });

  note('5-profit', 'sell-counterfactual', {
    exposedLotAfter,
    exposedSalePhase,
    exposedNoContractSell: {
      ok: exposedNoContractSell.ok,
      code: exposedNoContractSell.code,
      data: exposedNoContractSell.data,
    },
    signContract: { ok: signContract.ok, code: signContract.code, data: signContract.data },
    exposedSell: { ok: exposedSell.ok, code: exposedSell.code, data: exposedSell.data },
    protectBeforeSale: { ok: protectBeforeSale.ok, code: protectBeforeSale.code },
    protectedLotAfter,
    protectedSalePhase,
    protectedSignContract: {
      ok: protectedSignContract.ok,
      code: protectedSignContract.code,
    },
    protectedSell: { ok: protectedSell.ok, code: protectedSell.code, data: protectedSell.data },
    cashExposed: exposedSale.run.state.finance.cashCents,
    cashProtected: protectedSale.run.state.finance.cashCents,
    cashDeltaCents:
      protectedSale.run.state.finance.cashCents -
      exposedSale.run.state.finance.cashCents,
  });

  const artifact = {
    kind: 'root-crop-frost-cellar-probe',
    seed: SEED,
    generatedBy: 'probe script (deterministic, no model call)',
    probeDay,
    probeWeather,
    notes: JSON.parse(JSON.stringify(notes)) as ProbeNote[],
    contentHash: canonicalHash(
      JSON.parse(JSON.stringify(notes)) as ProbeNote[],
    ),
  };
  const outPath = join(
    dirname(fileURLToPath(import.meta.url)),
    'root-frost-cellar-probe-output.json',
  );
  mkdirSync(dirname(outPath), { recursive: true });
  writeFileSync(outPath, `${JSON.stringify(artifact, null, 2)}\n`);
  console.log(JSON.stringify({ probeDay, probeTMinC: probeWeather.tMinC, outPath, noteCount: notes.length }, null, 2));
}

await main();
