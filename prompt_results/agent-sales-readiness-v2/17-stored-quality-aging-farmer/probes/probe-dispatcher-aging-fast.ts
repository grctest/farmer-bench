/**
 * Fixed-seed (seed 1) fast dispatcher probe for the stored-quality appeal
 * chain. It creates a real seed-1 run, injects one harvested corn_early lot at
 * a known grade, then drives the real engine night tick and the real public
 * dispatcher tools:
 *
 *   get_observation -> get_spot_quote -> nightly aging (seed-1 engine) ->
 *   get_spot_quote -> manage_storage(dry) -> get_spot_quote -> settle_elevator
 *
 * Clock is positioned at evening each simulated day so each night is one
 * engine tick (the same `markets`/`agronomy` night systems run); the rest of
 * the season is not simulated by this probe.
 *
 * Run from the repository root:
 *   bun prompt_results/agent-sales-readiness-v2/17-stored-quality-aging-farmer/probes/probe-dispatcher-aging-fast.ts
 */
import { createRun, endPhase } from '../../../../src/farmbench/engine/facade.ts';
import { createSession, invokeTool } from '../../../../src/farmbench/runner/dispatcher.ts';
import { clockAtTick } from '../../../../src/farmbench/engine/clock.ts';

const log = (label: string, data: unknown) =>
  console.log(`${label} ${JSON.stringify(data)}`);

const run = await createRun({
  seed: '1',
  spatial: { cellM: 10, gridEnabled: false, zonesEnabled: false },
});
const session = createSession(run);
const st = () => session.run.state as any;

const call = (name: string, args: Record<string, unknown> = {}) =>
  invokeTool(session, name, args);

// Inject one harvested-grade corn_early lot (same fields a real harvest mints)
// with a storage-quality record so the nightly reader can age it.
const clock = st().clock;
const lotId = 'L-PROBE-1';
const injected = {
  id: lotId,
  productId: 'corn_early',
  quantity: 1000,
  unit: 'bu',
  grade: 'US No. 1',
  moisturePct: 15,
  valueCents: 1000 * 460,
  storageStructureId: 'grain_bin_hopper',
  storageQuality: {
    cropId: 'corn_early',
    handlingClass: 'grain',
    storedYearIndex: clock.yearIndex,
    storedDay: clock.day,
    storageLossPct: 0,
  },
};
session.run = {
  ...session.run,
  state: {
    ...session.run.state,
    inventory: [...session.run.state.inventory, injected as any],
  },
};

const snapshot = async (label: string) => {
  const lot = st().inventory.find((l: any) => l.id === lotId);
  const obs = await call('get_observation', {});
  const quote = await call('get_spot_quote', { lotId });
  const storage = await call('get_storage_status', { lotId });
  const salesKeys = (obs.data as any)?.sales === undefined ? null : Object.keys((obs.data as any).sales);
  const saleRow = (obs.data as any)?.sales?.saleableLots?.find(
    (r: any) => r.lotId === lotId,
  );
  const saleableIds = ((obs.data as any)?.sales?.saleableLots ?? []).slice(0, 5).map((r: any) => r.lotId);
  const storageRow = (obs.data as any)?.storage?.lots?.find(
    (r: any) => r.lotId === lotId,
  );
  log(label, {
    clock: st().clock,
    tickOk: JSON.stringify(clockAtTick(st().clock.ticks)) === JSON.stringify({ yearIndex: st().clock.yearIndex, day: st().clock.day, phase: st().clock.phase, ticks: st().clock.ticks }),
    salesKeys,
    saleableIds,
    grade: lot?.grade ?? null,
    moisturePct: lot?.moisturePct ?? null,
    storageQuality: lot?.storageQuality ?? null,
    saleableGrade: saleRow?.grade ?? null,
    saleableQuote: saleRow?.netQuoteCentsPerUnit ?? null,
    storageRow: storageRow ?? null,
    storageStatus: storage.data ?? null,
    quote: quote.data ?? null,
  });
  return { lot, quote: quote.data as any };
};

await snapshot('AT_HARVEST');

// Advance to evening, then run N nights (one engine tick per night) through
// the real market/agronomy night handlers.
let simDay = 1;
const runNights = (nights: number) => {
  for (let i = 0; i < nights; i += 1) {
    simDay += 1;
    // 4 phases/day, phase index 3 = night (see engine/clock.ts#PHASES).
    const nightTick = (simDay - 1) * 4 + 3;
    session.run = {
      ...session.run,
      state: {
        ...session.run.state,
        clock: clockAtTick(nightTick),
      },
    };
    session.run = endPhase(session.run, session.systems, session.expectedSystems, {
      validate: false,
    });
  }
};

runNights(42);
await snapshot('AFTER_42_NIGHTS');
runNights(40);
await snapshot('AFTER_82_NIGHTS');

// Drying after aging.
const dry = await call('manage_storage', {
  action: 'dry',
  lotId,
  targetMoisturePct: 12,
});
log('DRY_AFTER_AGING', { code: dry.code, data: dry.data });
await snapshot('AFTER_DRY');

// Deliver to the elevator and settle through the public sale tool.
session.run = {
  ...session.run,
  state: {
    ...session.run.state,
    inventory: (session.run.state as any).inventory.map((l: any) =>
      l.id === lotId ? { ...l, storageStructureId: 'elevator' } : l,
    ),
  },
};
log('BEFORE_SETTLE', { clock: st().clock, tickClock: clockAtTick(st().clock.ticks) });
const cashBefore = st().finance.cashCents;
const settled = await call('settle_elevator', { lotId, crop: 'corn_early', inspect: false });
log('SETTLE_ELEVATOR', {
  code: settled.code,
  data: settled.data,
  cashBefore,
  cashAfter: st().finance.cashCents,
  cashDelta: st().finance.cashCents - cashBefore,
});
