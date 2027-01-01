/** Depth batch: real automation effects, sensor irrigation and ergonomic injury. */
import { describe, expect, test } from 'bun:test';
import { expectTypeOf } from 'expect-type';
import { loadCatalogBundle } from '../../../src/farmbench/catalog/loader.ts';
import { runNightAutomations } from '../../../src/farmbench/engine/automation.ts';
import { buyAutomationAsset } from '../../../src/farmbench/engine/automation-assets.ts';
import {
  AUTO_FEED_KG_PER_HEAD,
  applyAutomationEffect,
} from '../../../src/farmbench/engine/automation-effects.ts';
import { createRun } from '../../../src/farmbench/engine/facade.ts';
import { theftNight } from '../../../src/farmbench/engine/finance/transfers-night.ts';
import { postLedgerEntry } from '../../../src/farmbench/engine/ledger.ts';
import {
  ergonomicInjuryRate,
  heatInjuryFactor,
} from '../../../src/farmbench/engine/safety-system.ts';
import { buildStartingState } from '../../../src/farmbench/engine/scenario.ts';
import {
  moistureNoiseMultiplier,
  sensorIrrigationAdvice,
} from '../../../src/farmbench/engine/sensor-irrigation.ts';
import type { FarmState } from '../../../src/farmbench/engine/state/types.ts';
import {
  createSession,
  invokeTool,
} from '../../../src/farmbench/runner/dispatcher.ts';

const catalog = await loadCatalogBundle();

/** Rich state with a funded ledger so asset purchases stay balanced. */
function funded(head = 80, speciesId?: 'dairy_cow') {
  const base = buildStartingState(catalog);
  const extra = 190_000_000;
  const ledger = postLedgerEntry(base.ledger, base.clock, 'test funding', [
    { accountId: 'cash', direction: 'debit', amountCents: extra },
    { accountId: 'owner_equity', direction: 'credit', amountCents: extra },
  ]);
  return {
    ...base,
    ledger,
    finance: { ...base.finance, cashCents: base.finance.cashCents + extra },
    livestock: base.livestock.map((herd, index) =>
      index === 0
        ? { ...herd, head, ...(speciesId === undefined ? {} : { speciesId }) }
        : herd,
    ),
  };
}

// @lat: [[unit-engine#Engine unit tests#effect completeness]]
describe('effect completeness', () => {
  test('a robotic milker satisfies the milking equipment gate', async () => {
    const base = funded(80, 'dairy_cow');
    const bought = buyAutomationAsset(
      base,
      'robotic_milker',
      undefined,
      base.clock,
    );
    expect(bought.ok).toBe(true);
    if (!bought.ok) throw new TypeError('purchase failed');
    const run = await createRun({ seed: 'robot-milker-gate' });
    const assets = bought.state.extendedSystems?.automationAssets;
    if (assets === undefined) throw new TypeError('no assets installed');
    const withRobot = {
      ...run.state,
      extendedSystems: {
        ...run.state.extendedSystems,
        automationAssets: assets,
      },
      livestock: [
        {
          id: 'H-GATE',
          speciesId: 'dairy_cow',
          head: 20,
          valueCents: 100_000,
          healthPct: 95,
          productUnits: 200,
          scc: 120,
          lactationDay: 60,
        },
      ],
    };
    const session = createSession({ ...run, state: withRobot });
    expect(
      session.run.state.machinery.machines.some(
        (machine) => machine.equipmentId === 'milking_parlor',
      ),
    ).toBe(false);
    const collected = await invokeTool(session, 'manage_livestock', {
      action: 'collect',
      herdId: 'H-GATE',
      product: 'milk',
    });
    expect(collected.code).toBe('OK');
  });

  test('automatic feeder draws feed and tops herd reserves', () => {
    const base = funded(20);
    const withFeed = {
      ...base,
      inventory: [
        ...base.inventory,
        {
          id: 'FEED-1',
          productId: 'cattle-grain',
          quantity: 500,
          unit: 'kg',
          valueCents: 10_000,
        },
      ],
    };
    const before = withFeed.livestock[0]?.feedReserveKg ?? 0;
    const result = applyAutomationEffect(
      withFeed,
      'auto_feeder',
      withFeed.clock,
    );
    expect(result.notes[0]?.code).toBe('AUTOMATION_FEED_DELIVERED');
    expect(result.state.livestock[0]?.feedReserveKg ?? 0).toBe(
      before + AUTO_FEED_KG_PER_HEAD * 20,
    );
    expect(
      result.state.inventory.find((lot) => lot.id === 'FEED-1')?.quantity,
    ).toBeLessThan(500);
  });

  test('egg collector banks laid eggs from accrued product units', () => {
    const base = funded();
    const withHerds = {
      ...base,
      livestock: [
        ...base.livestock.map((herd, index) =>
          index === 0
            ? {
                ...herd,
                speciesId: 'layer',
                head: 100,
                missedMilkings: 2,
                productUnits: 60,
              }
            : herd,
        ),
        {
          id: 'H-DAIRY',
          speciesId: 'dairy_cow',
          head: 20,
          valueCents: 100_000,
        },
      ],
    };
    const eggs = applyAutomationEffect(
      withHerds,
      'egg_collector',
      withHerds.clock,
    );
    expect(eggs.state.inventory.some((lot) => lot.productId === 'eggs')).toBe(
      true,
    );
    expect(eggs.state.inventory.some((lot) => lot.productId === 'milk')).toBe(
      false,
    );
    const again = applyAutomationEffect(
      eggs.state,
      'egg_collector',
      withHerds.clock,
    );
    expect(
      again.state.inventory.filter((lot) => lot.productId === 'eggs'),
    ).toHaveLength(1);
  });

  test('robotic milker stamps the milking clock without minting milk', () => {
    const base = funded();
    const withDairy = {
      ...base,
      livestock: [
        ...base.livestock,
        {
          id: 'H-DAIRY',
          speciesId: 'dairy_cow',
          head: 20,
          valueCents: 100_000,
          missedMilkings: 2,
        },
      ],
    };
    const milked = applyAutomationEffect(
      withDairy,
      'robotic_milker',
      withDairy.clock,
    );
    expect(
      milked.state.livestock.some((herd) => herd.missedMilkings === 1),
    ).toBe(false);
    const dairy = milked.state.livestock.find(
      (herd) => herd.speciesId === 'dairy_cow',
    );
    expect(dairy?.missedMilkings).toBe(0);
    expect(dairy?.lastMilkDay).toBe(withDairy.clock.day);
    // Milk itself must still pass through the gated collect path, which
    // the robotic milker satisfies in place of a milking parlor.
    expect(milked.state.inventory.some((lot) => lot.productId === 'milk')).toBe(
      false,
    );
  });

  test('scraper and ventilation change herd state', () => {
    const base = funded();
    const withHerds = {
      ...base,
      livestock: base.livestock.map((herd, index) =>
        index === 0 ? { ...herd, manureKg: 100, healthPct: 80 } : herd,
      ),
    };
    const scraped = applyAutomationEffect(
      withHerds,
      'auto_scraper',
      withHerds.clock,
    );
    expect(scraped.state.livestock[0]?.manureKg).toBeLessThan(100);
    const vented = applyAutomationEffect(
      scraped.state,
      'ventilation_controller',
      withHerds.clock,
    );
    expect(vented.state.livestock[0]?.healthPct ?? 0).toBeGreaterThan(80);
  });

  test('a Night rule with an installed asset changes real state', () => {
    const base = funded(100);
    const withFeed = {
      ...base,
      inventory: [
        ...base.inventory,
        {
          id: 'FEED-2',
          productId: 'cattle-grain',
          quantity: 500,
          unit: 'kg',
          valueCents: 10_000,
        },
      ],
      automation: {
        rules: [
          {
            id: 'AUTO-FEED',
            kind: 'auto_feeder' as const,
            enabled: true,
            createdYearIndex: 0,
            createdDay: 1,
          },
        ],
      },
    };
    const bought = buyAutomationAsset(
      withFeed,
      'auto_feeder',
      undefined,
      withFeed.clock,
    );
    expect(bought.ok).toBe(true);
    if (!bought.ok) throw new TypeError('purchase failed');
    const night = { ...bought.state.clock, phase: 'night' as const };
    const before = bought.state.livestock[0]?.feedReserveKg ?? 0;
    const after = runNightAutomations(bought.state, night, 'auto-feed-night');
    expect(after.executions[0]?.applied).toBe(true);
    expect(after.state.livestock[0]?.feedReserveKg ?? 0).toBeGreaterThan(
      before,
    );
  });

  test('soil probes tighten irrigation advice without revealing truth', () => {
    const base = buildStartingState(catalog);
    const field = base.fields[0];
    if (field === undefined) throw new TypeError('no field');
    const current = { yearIndex: base.clock.yearIndex, day: base.clock.day };
    const bare = moistureNoiseMultiplier(undefined, field.id, current);
    const probed = moistureNoiseMultiplier(
      [
        {
          id: 'S-PROBE',
          sensorId: 'soil_moisture_probe',
          kind: 'soil_probe',
          installedYearIndex: 0,
          installedDay: 1,
          fieldId: field.id,
          accuracy: 0.9,
          drift: 0.05,
          active: true,
        },
      ],
      field.id,
      current,
    );
    expect(probed).toBeLessThan(bare);
    const advice = sensorIrrigationAdvice(
      field,
      undefined,
      current,
      'irrigate-seed',
    );
    expect(advice.advisedMm).toBeGreaterThanOrEqual(0);
    expect(advice.confidencePct).toBe(0);
  });

  test('an enabled rule binds a continuous asset to the Night', () => {
    const base = funded(80, 'dairy_cow');
    const bought = buyAutomationAsset(
      base,
      'robotic_milker',
      undefined,
      base.clock,
    );
    expect(bought.ok).toBe(true);
    if (!bought.ok) throw new TypeError('purchase failed');
    const withDairy = {
      ...bought.state,
      livestock: [
        {
          id: 'H-ROBOT',
          speciesId: 'dairy_cow',
          head: 30,
          valueCents: 100_000,
          missedMilkings: 2,
        },
      ],
      automation: {
        rules: [
          {
            id: 'RULE-ROBOT',
            kind: 'set_milking' as const,
            enabled: true,
            assetId:
              bought.state.extendedSystems?.automationAssets?.assets[0]?.id ??
              '',
            createdYearIndex: bought.state.clock.yearIndex,
            createdDay: bought.state.clock.day,
          },
        ],
      },
    };
    const night = { ...withDairy.clock, phase: 'night' as const };
    const result = runNightAutomations(withDairy, night, 'robot-night');
    const dairy = result.state.livestock[0];
    expect(dairy?.missedMilkings).toBe(0);
    expect(dairy?.lastMilkDay).toBe(night.day);
    expect(
      result.executions.some((entry) =>
        entry.reason.startsWith('asset_executed:robotic_milker'),
      ),
    ).toBe(true);
  });

  test('a herd-linked asset only acts on its linked herd', () => {
    const base = funded(80);
    const withHerds = {
      ...base,
      livestock: [
        {
          id: 'H-A',
          speciesId: 'dairy_cow',
          head: 20,
          valueCents: 100_000,
          missedMilkings: 2,
        },
        {
          id: 'H-B',
          speciesId: 'dairy_cow',
          head: 20,
          valueCents: 100_000,
          missedMilkings: 2,
        },
      ],
    };
    const milked = applyAutomationEffect(
      withHerds,
      'robotic_milker',
      withHerds.clock,
      'H-A',
    );
    expect(
      milked.state.livestock.find((h) => h.id === 'H-A')?.missedMilkings,
    ).toBe(0);
    expect(
      milked.state.livestock.find((h) => h.id === 'H-B')?.missedMilkings,
    ).toBe(2);
  });

  test('schedule_irrigation proposes a pass from sensor advice', async () => {
    const run = await createRun({ seed: 'sensor-irrigation' });
    const session = createSession(run);
    const result = await invokeTool(session, 'schedule_irrigation', {
      fieldId: session.run.state.fields[0]?.id ?? 'F-001',
    });
    expect(['OK', 'NO_IRRIGATION_NEEDED']).toContain(result.code);
  });

  test('an irrigation controller tunes tracked pivots toward full uniformity', () => {
    const base = funded(80);
    const fields = base.fields.map((field, index) =>
      index === 0 ? { ...field, pivotUniformityPct: 70 } : field,
    );
    const withPivot = { ...base, fields };
    const tuned = applyAutomationEffect(
      withPivot,
      'irrigation_controller',
      withPivot.clock,
    );
    expect(tuned.state.fields[0]?.pivotUniformityPct).toBe(72);
    expect(tuned.notes[0]?.code).toBe('AUTOMATION_IRRIGATION_TUNED');
    const noPivot = applyAutomationEffect(
      base,
      'irrigation_controller',
      base.clock,
    );
    expect(noPivot.notes[0]?.code).toBe('AUTOMATION_NO_PIVOT');
  });

  test('a dryer controller moves wet lots toward safe moisture and bills energy', () => {
    const base = funded(80);
    const withWet = {
      ...base,
      inventory: [
        ...base.inventory,
        {
          id: 'WET-1',
          productId: 'corn',
          quantity: 1000,
          unit: 'bu',
          valueCents: 100_000,
          moisturePct: 20,
        },
      ],
    };
    const before = withWet.finance.cashCents;
    const dried = applyAutomationEffect(
      withWet,
      'grain_dryer_controller',
      withWet.clock,
    );
    const lot = dried.state.inventory.find((entry) => entry.id === 'WET-1');
    expect(lot?.moisturePct).toBe(15);
    expect(dried.state.finance.cashCents).toBeLessThan(before);
    expect(dried.notes[0]?.code).toBe('AUTOMATION_GRAIN_DRIED');
  });

  test('a dryer controller idles instead of debt-financing when cash is short', () => {
    const base = funded(80);
    const withWet = {
      ...base,
      finance: { ...base.finance, cashCents: 5 },
      inventory: [
        ...base.inventory,
        {
          id: 'WET-2',
          productId: 'corn',
          quantity: 1000,
          unit: 'bu' as const,
          valueCents: 100_000,
          moisturePct: 20,
        },
      ],
    };
    const result = applyAutomationEffect(
      withWet,
      'grain_dryer_controller',
      withWet.clock,
    );
    expect(result.notes[0]?.code).toBe('AUTOMATION_NO_CASH');
    expect(
      result.state.inventory.find((entry) => entry.id === 'WET-2')?.moisturePct,
    ).toBe(20);
    expect(result.state.finance.cashCents).toBe(5);
  });

  test('a security camera cuts a Night theft loss', () => {
    const base = funded(80);
    const clock = { ...base.clock, phase: 'night' as const, ticks: 10 };
    const event = {
      id: 'EVT-THEFT',
      eventId: 'theft',
      name: 'Theft',
      day: clock.day,
      yearIndex: clock.yearIndex,
      phase: clock.phase,
      startTick: clock.ticks,
      expiresAtTick: clock.ticks + 1,
      severity: 'high' as const,
      affectedSystems: [],
    };
    const withEvent = { ...base, events: [...base.events, event] };
    const ctx = { clock, seed: 'theft', inspectionProbability: 0 };
    const exposed = theftNight(withEvent, ctx);
    const bought = buyAutomationAsset(
      base,
      'security_camera',
      undefined,
      clock,
    );
    expect(bought.ok).toBe(true);
    if (!bought.ok) throw new TypeError('purchase failed');
    const cameraId = bought.assetId;
    if (cameraId === undefined) throw new TypeError('missing camera id');
    // An unbound camera is idle: it only deters while an enabled security rule
    // binds it (SC-M1), so bind the camera before the Night theft pass.
    const boundState: FarmState = {
      ...bought.state,
      automation: {
        rules: [
          {
            id: 'RULE-SECURITY-1',
            kind: 'security',
            enabled: true,
            assetId: cameraId,
            createdYearIndex: clock.yearIndex,
            createdDay: clock.day,
          },
        ],
      },
      events: [...bought.state.events, event],
    };
    const guarded = theftNight(boundState, ctx);
    const exposedLoss = withEvent.finance.cashCents - exposed.finance.cashCents;
    const guardedLoss =
      bought.state.finance.cashCents - guarded.finance.cashCents;
    // 80,000c published theft exposure × 0.5 magnitude band, no deterrence.
    expect(exposedLoss).toBe(40_000);
    expect(guardedLoss).toBeLessThan(exposedLoss);
  });

  test('repetitive work adds an ergonomic strain hazard', () => {
    expect(ergonomicInjuryRate(4, 50)).toBe(0);
    expect(ergonomicInjuryRate(7, 50)).toBeGreaterThan(0);
    expect(ergonomicInjuryRate(10, 50)).toBeGreaterThan(0);
    expect(ergonomicInjuryRate(10, 90)).toBeGreaterThan(
      ergonomicInjuryRate(10, 20),
    );
    expect(heatInjuryFactor(32)).toBe(1);
  });
});

// Compile-time type contracts (checked by `tsc --noEmit`; erased at runtime).
expectTypeOf(applyAutomationEffect).not.toBeAny();
expectTypeOf(sensorIrrigationAdvice).not.toBeAny();
expectTypeOf(ergonomicInjuryRate).not.toBeAny();
