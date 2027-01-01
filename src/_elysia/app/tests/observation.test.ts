import { describe, expect, test } from 'bun:test';
import {
  competitorArenaSummary,
  createRun,
  createSession,
} from '../src/benchmark.ts';
import type { SessionView } from '../src/protocol.ts';
import {
  buildTurnContext,
  nightCloseView,
  redactSeeds,
  spatialView,
} from '../src/sessions/observation.ts';

// @lat: [[unit-dashboard-server#Server dashboard tests#observation]]
function sessionView(runRef: string): SessionView {
  return {
    sessionId: 'session-test',
    runRef,
    mode: 'manual',
    status: 'awaiting_turn',
    participant: 'local',
    seedVisible: false,
    day: 1,
    yearIndex: 0,
    horizonDays: 365,
    phase: 'morning',
    roundsLeft: 4,
    cashCents: 0,
    debtCents: 0,
    autonomyLabel: 'human',
    practice: false,
    resumable: false,
    createdAt: '2026-01-01T00:00:00.000Z',
    updatedAt: '2026-01-01T00:00:00.000Z',
  };
}

describe('turn context desk projections', () => {
  test('projects bounded desk views alongside the flat context', async () => {
    const run = await createRun({ seed: 'desk-projection' });
    const session = createSession(run);
    const context = buildTurnContext({
      session,
      sessionView: sessionView('run-ref'),
      turnId: 'turn-1',
      round: 0,
      phase: 'morning',
    });
    expect(context.desks).toBeDefined();
    expect(Object.keys(context.desks ?? {}).length).toBeGreaterThan(0);
    expect(context.desks?.finance).toBeDefined();
    expect(context.desks?.tax).toMatchObject({
      filedThisYear: false,
      extensionThisYear: false,
    });
    expect(typeof context.desks?.tax?.balanceDueCents).toBe('number');
    expect(context.desks?.labour).toMatchObject({
      assessedPenaltyCents: 0,
      penaltyNoticeCount: 0,
      reserveConfigured: false,
      enablingTool: 'get_labour_compliance_status',
      reserveEnablingTool: 'set_labour_reserve',
    });
    expect(Array.isArray(context.desks?.labour?.unfiledMarkers)).toBe(true);
    expect(context.desks?.community?.reputation).toBeDefined();
    expect(context.desks?.community?.regulatorStanding).toBeDefined();
    expect(context.desks?.beneficials?.profiles.length).toBeGreaterThan(0);
    expect(context.desks?.beneficials?.maxActivePerField).toBeGreaterThan(0);
    expect(context.desks?.ecology?.wildlife?.controls.length).toBeGreaterThan(
      0,
    );
    expect(context.desks?.ecology?.wildlife?.species?.length).toBeGreaterThan(
      0,
    );
    expect(context.desks?.ecology?.wildlife?.maxDamageShare).toBe(0.18);
    expect(context.desks?.equipment?.fuel?.yardCapacityL).toBe(2000);
    expect(context.desks?.speciesChores?.due).toBeGreaterThanOrEqual(0);
    expect(Array.isArray(context.desks?.speciesChores?.chores)).toBe(true);
    expect(context.desks?.disaster?.aid.map((row) => row.kind)).toEqual([
      'feed',
      'grazing',
    ]);
    expect(Array.isArray(context.desks?.disaster?.events)).toBe(true);
    expect(context.desks?.disaster?.response.advisory).toBe(true);
    expect(context.desks?.disaster?.response.gradePublished).toBe(true);
    expect(context.desks?.disaster?.response.grade?.letter).toBe('A');
    expect(context.desks?.disaster?.unpublished.length).toBeGreaterThan(0);
    expect(context.desks?.equipment?.fuel?.yardDieselL).toBeGreaterThanOrEqual(
      0,
    );
    expect(context.guards).toBeUndefined();
    expect(context.desks?.equipment?.fuel?.quoteCentsPerL).toBeGreaterThan(0);
    expect(
      context.desks?.equipment?.fuel?.deliveryFeeCentsPerL,
    ).toBeGreaterThan(0);
    expect(
      context.desks?.equipment?.fuel?.elevatorPumpPremiumCentsPerL,
    ).toBeGreaterThan(0);
    expect(context.desks?.equipment?.fuel?.bulkTiers?.length).toBeGreaterThan(
      0,
    );
    const dealer = context.desks?.equipment?.dealerMachines ?? [];
    expect(dealer.length).toBeGreaterThan(0);
    for (const machine of dealer) {
      expect(machine.name.length).toBeGreaterThan(0);
      expect(machine.purchasePriceCents).toBeGreaterThan(0);
      expect(machine.leadTimeDays).toBeGreaterThanOrEqual(0);
      expect(machine.capabilities.length).toBeGreaterThan(0);
    }
    expect(JSON.stringify(context.desks)).not.toContain('"seed"');
  });

  test('the ledger desk publishes the trial balance and cash bridge', async () => {
    const run = await createRun({ seed: 'ledger-desk' });
    const session = createSession(run);
    const context = buildTurnContext({
      session,
      sessionView: sessionView('run-ref'),
      turnId: 'turn-1',
      round: 0,
      phase: 'morning',
    });
    const ledger = context.desks?.ledger;
    expect(ledger).toBeDefined();
    if (ledger === undefined) return;
    expect(ledger.cashOnHandCents).toBeGreaterThan(0);
    expect(ledger.cashAccountCents).toBe(ledger.cashOnHandCents);
    expect(ledger.trialBalance.length).toBeGreaterThan(0);
    expect(ledger.trialBalance.every((row) => row.balanceCents !== 0)).toBe(
      true,
    );
    expect(ledger.postings.length).toBeGreaterThan(0);
    expect(ledger.postings.length).toBeLessThanOrEqual(ledger.postingTotal);
    expect(ledger.closed).toBe(false);
    expect(ledger.bankruptcyReason).toBeNull();
  });

  test('weather outlook rows carry their source and estimate tag', async () => {
    const run = await createRun({ seed: 'weather-outlook' });
    const session = createSession(run);
    const context = buildTurnContext({
      session,
      sessionView: sessionView('run-ref'),
      turnId: 'turn-1',
      round: 0,
      phase: 'morning',
    });
    expect(context.weather.days).toHaveLength(7);
    const today = context.weather.days[0];
    expect(today?.basis).toBe('settled');
    expect(today?.estimate).toBeUndefined();
    expect(today?.day).toBe(context.session.day);
    for (const day of context.weather.days.slice(1)) {
      expect(day.estimate).toBe(true);
      expect(['engine-band', 'seeded-outlook']).toContain(day.basis);
      if (day.basis === 'engine-band') {
        expect(day.band).toBeDefined();
      }
      if (day.band !== undefined) {
        for (const band of [
          day.band.tMinC,
          day.band.tMaxC,
          day.band.precipMm,
        ]) {
          if (band === undefined) continue;
          expect(band.p10).toBeLessThanOrEqual(band.p50);
          expect(band.p50).toBeLessThanOrEqual(band.p90);
        }
      }
    }
  });
});

describe('typed machine and field-history projections', () => {
  test('machines carry fuel, calibration and service detail', async () => {
    const run = await createRun({ seed: 'machine-projection' });
    const session = createSession(run);
    const context = buildTurnContext({
      session,
      sessionView: sessionView('run-ref'),
      turnId: 'turn-1',
      round: 0,
      phase: 'morning',
    });
    let sawCatalogPower = false;
    for (const machine of context.machines) {
      expect(typeof machine.machineId).toBe('string');
      expect(typeof machine.condition).toBe('number');
      expect(typeof machine.resaleValueCents).toBe('number');
      if (machine.fuelPct !== undefined) {
        expect(machine.fuelPct).toBeGreaterThanOrEqual(0);
        expect(machine.fuelPct).toBeLessThanOrEqual(100);
      }
      if (machine.tier !== undefined) {
        expect(['T1', 'T2', 'T3']).toContain(machine.tier);
      }
      if (machine.powerHp !== undefined) {
        expect(machine.powerHp).toBeGreaterThan(0);
        sawCatalogPower = true;
      }
      for (const row of machine.calibration ?? []) {
        expect(typeof row.kind).toBe('string');
        expect(Number.isFinite(row.lastCalibratedDayOrdinal)).toBe(true);
        if (row.intervalDays !== undefined) {
          expect(row.dueDayOrdinal).toBe(
            row.lastCalibratedDayOrdinal + row.intervalDays,
          );
          expect(typeof row.overdue).toBe('boolean');
        }
      }
    }
    expect(sawCatalogPower).toBe(true);
    expect(JSON.stringify(context.machines)).not.toContain('"seed"');
  });

  test('machines publish fitted factory options such as the lime kit', async () => {
    const run = await createRun({ seed: 'machine-options-projection' });
    const target = run.state.machinery.machines[0];
    if (target === undefined) throw new Error('missing machine');
    (
      target as { configure?: { installedOptions?: readonly string[] } }
    ).configure = { installedOptions: ['lime_spreader_kit'] };
    const session = createSession(run);
    const context = buildTurnContext({
      session,
      sessionView: sessionView('run-ref'),
      turnId: 'turn-1',
      round: 0,
      phase: 'morning',
    });
    const projected = context.machines.find(
      (machine) => machine.machineId === target.machineId,
    );
    expect(projected?.installedOptions).toEqual(['lime_spreader_kit']);
  });

  test('field history is bounded to four seasons with a diversity index', async () => {
    const run = await createRun({ seed: 'history-projection' });
    const session = createSession(run);
    const context = buildTurnContext({
      session,
      sessionView: sessionView('run-ref'),
      turnId: 'turn-1',
      round: 0,
      phase: 'morning',
    });
    const rows = context.desks?.crop?.fieldHistory ?? [];
    expect(rows.length).toBeGreaterThan(0);
    expect(rows.length).toBeLessThanOrEqual(40);
    for (const row of rows) {
      expect(row.seasons.length).toBeLessThanOrEqual(4);
      expect(row.distinctCrops).toBe(
        new Set(row.seasons.map((season) => season.cropId)).size,
      );
      if (row.diversityIndex !== undefined) {
        expect(row.diversityIndex).toBeGreaterThanOrEqual(0);
        expect(row.diversityIndex).toBeLessThanOrEqual(1);
      }
    }
  });
});

describe('market, flower and forage projections', () => {
  test('market desk exposes bounded closes and a spike multiplier', async () => {
    const run = await createRun({ seed: 'market-projection' });
    const session = createSession(run);
    const context = buildTurnContext({
      session,
      sessionView: sessionView('run-ref'),
      turnId: 'turn-1',
      round: 0,
      phase: 'morning',
    });
    const market = context.desks?.market;
    expect(market).toBeDefined();
    expect(market?.recentCloses.length).toBeLessThanOrEqual(40);
    for (const close of market?.recentCloses ?? []) {
      expect(Number.isInteger(close.day)).toBe(true);
      expect(Object.keys(close.pricesCents).length).toBeLessThanOrEqual(64);
    }
    for (const event of market?.events ?? []) {
      expect(typeof event.eventId).toBe('string');
      expect(['low', 'medium', 'high']).toContain(event.severity);
    }
    expect(market?.futuresCurve.length).toBeLessThanOrEqual(8);
    for (const curve of market?.futuresCurve ?? []) {
      expect(curve.spotCents).toBeGreaterThan(0);
      for (const point of curve.points) {
        expect(point.quoteCents).toBeGreaterThan(0);
        expect(point.deliveryDay).toBeGreaterThanOrEqual(1);
        expect(point.deliveryDay).toBeLessThanOrEqual(365);
      }
    }
  });

  test('sales desk projects the contract book, redacted negotiations and receipts', async () => {
    const run = await createRun({ seed: 'sales-book-projection' });
    const session = createSession(run);
    const state = session.run.state;
    const patched = {
      ...state,
      market: {
        ...(state.market ?? {}),
        pricesCents: { corn: 500 },
        basePricesCents: { corn: 480 },
        priceProvenance: {
          corn: {
            sourceId: 'CAT-1',
            sourceLabel: 'Catalog quote',
            confidence: 'high',
            citation: 'catalog',
          },
        },
        contracts: [
          {
            id: 'C-1',
            type: 'forward',
            pricingVariant: 'hta',
            cropId: 'corn',
            buyer: 'elevator',
            quantity: 1000,
            unit: 'bu',
            priceCentsPerUnit: 480,
            deliveryYearIndex: 0,
            deliveryDay: 120,
            status: 'open',
            deliveredQuantity: 400,
            shortfallQuantity: 0,
            receivableCents: 25_000,
            paymentYearIndex: 0,
            paymentDay: 140,
            settlementCents: null,
          },
        ],
      },
      extendedSystems: {
        ...(state.extendedSystems ?? {}),
        marketSalePaths: {
          contracts: state.extendedSystems?.marketSalePaths?.contracts ?? 0,
          blacklistedBuyers: ['elevator'],
        },
      },
      negotiation: {
        sessions: [
          {
            id: 'N-1',
            counterpartyId: 'elevator',
            counterpartyKind: 'buyer',
            subjectKind: 'output',
            status: 'open',
            openedYearIndex: 0,
            openedDay: 30,
            maxRounds: 4,
            fairPriceCents: 500,
            reservationPriceCents: 1234,
            offers: [
              {
                round: 1,
                by: 'farmer',
                priceCents: 470,
                yearIndex: 0,
                day: 30,
              },
              {
                round: 1,
                by: 'counterparty',
                priceCents: 460,
                yearIndex: 0,
                day: 30,
              },
            ],
          },
        ],
      },
      elevator: {
        ...(state.elevator ?? { tickets: 0 }),
        settlements: [
          {
            ticketId: 'SETTLE-WO-1-0-5-LOT-1',
            lotId: 'LOT-1',
            yearIndex: 0,
            day: 5,
            netCents: 12_345,
            workOrderId: 'WO-1',
          },
        ],
      },
      supplyShocks: {
        records: [
          {
            id: 'SH-1',
            shockId: 'fertilizer-port',
            category: 'fertilizer',
            status: 'active',
            startedYearIndex: 0,
            startedDay: 3,
            expiresYearIndex: 0,
            expiresDay: 20,
            severity: 0.5,
            priceMultiplier: 1.2,
            rationingPct: 60,
            affectedProductCategories: ['fertilizer'],
          },
          {
            id: 'SH-2',
            shockId: 'old-parts',
            category: 'parts',
            status: 'expired',
            startedYearIndex: 0,
            startedDay: 1,
            expiresYearIndex: 0,
            expiresDay: 2,
            severity: 0.1,
          },
        ],
      },
    } as unknown as typeof state;
    const context = buildTurnContext({
      session: { ...session, run: { ...session.run, state: patched } },
      sessionView: sessionView('run-ref'),
      turnId: 'turn-1',
      round: 0,
      phase: 'morning',
    });
    const contracts = context.desks?.sales?.contracts;
    expect(contracts?.contracts?.[0]).toMatchObject({
      id: 'C-1',
      variant: 'hta',
      remainingQuantity: 600,
      deliveredQuantity: 400,
      enablingTool: 'get_contract_terms',
    });
    expect(contracts?.contracts?.[0]?.settlementCents).toBeNull();
    expect(contracts?.receivables?.[0]).toMatchObject({
      contractId: 'C-1',
      dueDay: 140,
      amountCents: 25_000,
    });
    expect(contracts?.negotiations?.[0]).toMatchObject({
      id: 'N-1',
      agreedPriceCents: null,
      enablingTool: 'get_negotiation_status',
    });
    expect(contracts?.negotiations?.[0]).toMatchObject({
      markCents: 500,
      bandMinCents: 250,
      bandMaxCents: 1000,
      bandMinMultiple: 0.5,
      bandMaxMultiple: 2,
      tradeBlock: {
        code: 'BUYER_SUSPENDED',
        enablingTool: 'appeal_contract_default',
      },
    });
    expect(contracts?.negotiations?.[0]?.offers).toHaveLength(2);
    expect(JSON.stringify(contracts)).not.toContain('reservationPriceCents');
    expect(JSON.stringify(contracts?.negotiations ?? [])).not.toContain('1234');
    const receipts = context.desks?.sales?.settlementReceipts;
    expect(receipts?.receipts[0]).toMatchObject({
      ticketId: 'SETTLE-WO-1-0-5-LOT-1',
      netCents: 12_345,
      workOrderId: 'WO-1',
    });
    expect(receipts?.totalCents).toBe(12_345);
    expect(receipts?.unpublished?.[0]?.field).toBe('lineItems');
    const corn = context.marketPrices.find((row) => row.productId === 'corn');
    expect(corn).toMatchObject({
      priceCents: 500,
      basePriceCents: 480,
      changeCents: 20,
      sourceId: 'CAT-1',
      confidence: 'high',
    });
    expect(context.desks?.market?.supplyShocks).toHaveLength(1);
    expect(context.desks?.market?.supplyShocks?.[0]).toMatchObject({
      id: 'SH-1',
      category: 'fertilizer',
      priceMultiplier: 1.2,
      rationingPct: 60,
      expiresDay: 20,
    });
  });

  test('the flower enterprise publishes the grade ladder with monotonic haircuts', async () => {
    const run = await createRun({ seed: 'flower-ladder-projection' });
    const state = {
      ...run.state,
      ledger: {
        ...run.state.ledger,
        postings: [
          ...run.state.ledger.postings,
          {
            id: 'FL-LADDER-COOLER',
            day: 1,
            phase: 'morning' as const,
            tick: 0,
            memo: 'Build flower cooler FL-LADDER',
            entries: [
              {
                accountId: 'structures',
                direction: 'debit' as const,
                amountCents: 2_000,
              },
              {
                accountId: 'cash',
                direction: 'credit' as const,
                amountCents: 2_000,
              },
            ],
          },
        ],
      },
    };
    const session = createSession({ ...run, state });
    const context = buildTurnContext({
      session,
      sessionView: sessionView('run-ref'),
      turnId: 'turn-1',
      round: 0,
      phase: 'morning',
    });
    const ladder = context.desks?.flowerEnterprise?.gradeLadder ?? [];
    expect(ladder.map((row) => row.grade)).toEqual([
      'florist_a',
      'florist_b',
      'florist_c',
      'cull',
    ]);
    const haircuts = ladder.map((row) => row.haircutPct);
    expect(haircuts).toEqual([...haircuts].sort((left, right) => left - right));
    expect(haircuts[0]).toBe(0);
    expect(haircuts.at(-1)).toBeGreaterThan(0);
  });

  test('equipment desk exposes forage lots with bounded risk fields', async () => {
    const run = await createRun({ seed: 'forage-projection' });
    const session = createSession(run);
    const context = buildTurnContext({
      session,
      sessionView: sessionView('run-ref'),
      turnId: 'turn-1',
      round: 0,
      phase: 'morning',
    });
    for (const lot of context.desks?.equipment?.forageLots ?? []) {
      expect(typeof lot.lotId).toBe('string');
      expect(typeof lot.moisturePct).toBe('number');
      if (lot.combustionRiskPct !== undefined) {
        expect(lot.combustionRiskPct).toBeGreaterThanOrEqual(0);
      }
    }
  });

  test('equipment desk projects curing windrows with a bale-window estimate', async () => {
    const run = await createRun({ seed: 'forage-windrow-projection' });
    const fieldId = run.state.fields[0]?.id;
    if (fieldId === undefined) throw new TypeError('no field');
    const state = {
      ...run.state,
      extendedSystems: {
        ...run.state.extendedSystems,
        forage: {
          fields: [
            {
              fieldId,
              cropId: 'alfalfa' as const,
              cutYearIndex: 0,
              cutDay: 1,
              moisturePct: 35,
              qualityPct: 88,
              rainHits: 0,
              status: 'curing' as const,
            },
          ],
          lots: [],
          tests: [],
        },
      },
    };
    const session = createSession({ ...run, state });
    const context = buildTurnContext({
      session,
      sessionView: sessionView('run-ref'),
      turnId: 'turn-1',
      round: 0,
      phase: 'morning',
    });
    const windrows = context.desks?.equipment?.forageWindrows ?? [];
    expect(windrows).toHaveLength(1);
    const [windrow] = windrows;
    expect(windrow?.fieldId).toBe(fieldId);
    expect(windrow?.cropId).toBe('alfalfa');
    expect(windrow?.safeMoistureMinPct).toBe(15);
    expect(windrow?.safeMoistureMaxPct).toBe(18);
    expect(windrow?.horizonDays).toBe(7);
    expect(
      windrow?.daysToBaleWindow === null ||
        typeof windrow?.daysToBaleWindow === 'number',
    ).toBe(true);
    expect(context.desks?.equipment?.forageEarlyCutPremium).toBeGreaterThan(1);
    expect(typeof context.desks?.equipment?.forageCutWindow?.canCut).toBe(
      'boolean',
    );
  });
});

describe('pest profile projection', () => {
  test('lists crop-relevant profiles with a provisional flag', async () => {
    const run = await createRun({ seed: 'pest-projection' });
    const session = createSession(run);
    const context = buildTurnContext({
      session,
      sessionView: sessionView('run-ref'),
      turnId: 'turn-1',
      round: 0,
      phase: 'morning',
    });
    const rows = context.desks?.pest?.fieldPests ?? [];
    for (const row of rows) {
      expect(typeof row.fieldId).toBe('string');
      expect(row.profiles.length).toBeGreaterThan(0);
      for (const profile of row.profiles) {
        expect(typeof profile.profileId).toBe('string');
        expect(typeof profile.provisional).toBe('boolean');
        expect(profile.actionThreshold).toBeGreaterThanOrEqual(0);
        expect(profile.maxYieldLossPct).toBeGreaterThanOrEqual(0);
      }
    }
  });

  test('publishes the engine crop-protection label catalog', async () => {
    const run = await createRun({ seed: 'pest-projection' });
    const session = createSession(run);
    const context = buildTurnContext({
      session,
      sessionView: sessionView('run-ref'),
      turnId: 'turn-1',
      round: 0,
      phase: 'morning',
    });
    const labels = context.desks?.pest?.labels ?? [];
    expect(labels.length).toBeGreaterThan(0);
    for (const label of labels) {
      expect(typeof label.productId).toBe('string');
      expect(label.maxRateLPerAcre).toBeGreaterThan(0);
      expect(label.maxWindMph).toBeGreaterThan(0);
      expect(label.reiHours).toBeGreaterThan(0);
      expect(label.phiDays).toBeGreaterThanOrEqual(0);
      expect(typeof label.bloomRestricted).toBe('boolean');
    }
    expect(context.desks?.pest?.stageLadder).toContain('vegetative');
    expect(context.desks?.pest?.reiModes).toContain('blocked');
    expect(context.desks?.pest?.labelBasis).toContain('provisional');
  });
});

describe('dryer and rotation projections', () => {
  test('rotation verdicts carry the engine interval and penalty', async () => {
    const run = await createRun({ seed: 'rotation-projection' });
    const session = createSession(run);
    const context = buildTurnContext({
      session,
      sessionView: sessionView('run-ref'),
      turnId: 'turn-1',
      round: 0,
      phase: 'morning',
    });
    for (const row of context.desks?.crop?.fieldHistory ?? []) {
      if (row.rotation === undefined) continue;
      expect(typeof row.rotation.cropId).toBe('string');
      expect(row.rotation.requiredIntervalYears).toBeGreaterThanOrEqual(0);
      expect(row.rotation.penaltyFactor).toBeLessThanOrEqual(1);
      expect(row.rotation.penaltyFactor).toBeGreaterThanOrEqual(0.7);
      expect(Array.isArray(row.rotation.reasons)).toBe(true);
    }
  });

  test('dryer asset is bounded and typed when persisted', async () => {
    const run = await createRun({ seed: 'dryer-projection' });
    const session = createSession(run);
    const context = buildTurnContext({
      session,
      sessionView: sessionView('run-ref'),
      turnId: 'turn-1',
      round: 0,
      phase: 'morning',
    });
    const dryer = context.desks?.equipment?.dryer;
    if (dryer !== undefined) {
      expect(typeof dryer.id).toBe('string');
      expect(dryer.capacityBuPerHour).toBeGreaterThan(0);
      expect(dryer.fuelLitresPerBu).toBeGreaterThan(0);
    }
  });
});

describe('seed redaction', () => {
  const runSeed = 'run-2026-12-11-7f3c2a9e-blind';

  test('the run seed never appears and seedbank state survives', async () => {
    const run = await createRun({ seed: runSeed });
    const field = run.state.fields[0] as { weedSeedbank?: number } | undefined;
    if (field === undefined) throw new Error('opening state has no field');
    field.weedSeedbank = 0.62;
    const session = createSession(run);
    const context = buildTurnContext({
      session,
      sessionView: sessionView('run-ref'),
      turnId: 'turn-1',
      round: 0,
      phase: 'morning',
    });
    const projected = JSON.stringify(context);
    expect(projected).not.toContain(runSeed);
    expect(projected).toContain('seedQuality');
    const alerts = context.alerts as readonly {
      readonly id?: string;
      readonly data?: Readonly<Record<string, unknown>>;
    }[];
    const projection = alerts.find((alert) =>
      alert.id?.startsWith('weed_projection:'),
    );
    expect(projection).toBeDefined();
    expect(projection?.data?.['persistedSeedbank']).toBe(0.62);
    expect(projection?.data?.['projectedSeedbank']).toBeGreaterThan(0);
  });

  test('only RNG seed keys are dropped from the projection', () => {
    const redacted = redactSeeds({
      seed: runSeed,
      rngSeed: runSeed,
      rng_seed: runSeed,
      runSeed,
      weatherSeed: runSeed,
      seedbank: 0.42,
      seedLots: [{ id: 'LOT-1' }],
      seedUnits: 12,
      seedQuality: 0.9,
    }) as Record<string, unknown>;
    for (const key of ['seed', 'rngSeed', 'runSeed', 'weatherSeed']) {
      expect(redacted[key]).toBeUndefined();
    }
    expect(redacted['seedbank']).toBe(0.42);
    expect(redacted['seedLots']).toEqual([{ id: 'LOT-1' }]);
    expect(redacted['seedUnits']).toBe(12);
    expect(redacted['seedQuality']).toBe(0.9);
  });
});

describe('crew and contractor projections', () => {
  test('the owner is the first crew row and is unpaid', async () => {
    const run = await createRun({ seed: 'owner-crew-row' });
    const session = createSession(run);
    const context = buildTurnContext({
      session,
      sessionView: sessionView('run-ref'),
      turnId: 'turn-1',
      round: 0,
      phase: 'morning',
    });
    const owner = context.workers.find(
      (raw) => (raw as Record<string, unknown>)['owner'] === true,
    ) as Record<string, unknown> | undefined;
    expect(owner).toBeDefined();
    expect(owner?.['workerId']).toBe('W-owner');
    expect(owner?.['wageCentsPerHour']).toBe(0);
    expect(typeof owner?.['hoursUsedToday']).toBe('number');
    expect(typeof owner?.['spanLimit']).toBe('number');
    expect(context.workers[0]).toBe(owner);
  });

  test('contractor standing publishes its pool allocation factor', async () => {
    const run = await createRun({ seed: 'contractor-allocation' });
    const session = createSession(run);
    const context = buildTurnContext({
      session,
      sessionView: sessionView('run-ref'),
      turnId: 'turn-1',
      round: 0,
      phase: 'morning',
    });
    const contractor = context.desks?.contractor;
    expect(contractor?.contractorScore).toBeGreaterThanOrEqual(0);
    expect(contractor?.contractorScore).toBeLessThanOrEqual(100);
    expect(contractor?.contractorAllocationFactor).toBeGreaterThanOrEqual(0.8);
    expect(contractor?.contractorAllocationFactor).toBeLessThanOrEqual(1.2);
  });

  test('community slice carries neighbour detail and aggregate standing', async () => {
    const run = await createRun({ seed: 'community-detail' });
    const session = createSession(run);
    const context = buildTurnContext({
      session,
      sessionView: sessionView('run-ref'),
      turnId: 'turn-1',
      round: 0,
      phase: 'morning',
    });
    expect(Array.isArray(context.desks?.community?.neighbours)).toBe(true);
    const standing = context.desks?.community?.standing as
      | Record<string, unknown>
      | undefined;
    expect(typeof standing?.['averageStanding']).toBe('number');
    expect(typeof standing?.['band']).toBe('string');
  });
});

describe('notice, domain and cash-flow projections', () => {
  test('notices keep the engine total beside the visible slice', async () => {
    const run = await createRun({ seed: 'notice-projection' });
    const session = createSession(run);
    const context = buildTurnContext({
      session,
      sessionView: sessionView('run-ref'),
      turnId: 'turn-1',
      round: 0,
      phase: 'morning',
    });
    const notices = context.notices ?? [];
    expect(context.noticeCount).toBe(
      notices.length + (context.noticesDropped ?? 0),
    );
    for (const notice of notices) {
      expect(typeof notice.id).toBe('string');
      expect(typeof notice.code).toBe('string');
      expect(typeof notice.message).toBe('string');
      expect(typeof notice.day).toBe('number');
      expect(typeof notice.phase).toBe('string');
    }
  });

  test('domains, cash flow, capacity and the build stamp are projected', async () => {
    const run = await createRun({ seed: 'desk-foundation-projection' });
    const session = createSession(run);
    const context = buildTurnContext({
      session,
      sessionView: sessionView('run-ref'),
      turnId: 'turn-1',
      round: 0,
      phase: 'morning',
    });
    expect(context.domains).toContain('farm');
    expect(context.cashFlow?.horizonDays).toBe(14);
    expect(typeof context.cashFlow?.payableCents).toBe('number');
    expect(typeof context.cashFlow?.critical).toBe('boolean');
    expect(typeof context.capacity?.crewSlots).toBe('number');
    expect(typeof context.capacity?.machineSlots).toBe('number');
    expect(context.desks?.herdWork).toMatchObject({
      fridgeTempC: 4,
      fridgeExcursions: 0,
      vaccineEfficacy: 1,
      enablingTool: 'manage_herd_work',
    });
    expect(context.desks?.herdWork?.sessions).toEqual([]);
    expect(context.builtAt?.day).toBe(context.session.day);
    expect(context.builtAt?.phase).toBe(context.session.phase);
    for (const order of context.workOrders) {
      expect(typeof order.id).toBe('string');
      expect(typeof order.status).toBe('string');
      expect(typeof order.progressPct).toBe('number');
    }
  });

  test('manure and value-added desk slices read the state they describe', async () => {
    const run = await createRun({ seed: 'desk-manure-projection' });
    const session = createSession(run);
    const state = session.run.state;
    const patched = {
      ...state,
      extendedSystems: {
        ...state.extendedSystems,
        pollutionRider: { active: true, capCents: 250_000 },
        manureStorage: {
          facilities: [
            {
              id: 'MF-1',
              kind: 'pit',
              capacityKg: 9000,
              levelKg: 7200,
              conditionPct: 80,
            },
          ],
          windrows: [
            {
              id: 'W-1',
              facilityId: 'MF-1',
              builtYearIndex: 0,
              builtDay: 1,
              feedstockKg: 1200,
              turnCount: 1,
              temperatureC: 60,
              cured: false,
              lastTurnDay: 1,
              feedstockSpeciesId: 'swine',
              finishedKg: 0,
              lostKg: 0,
            },
          ],
          hauls: [],
          massLedger: {
            filledKg: 8000,
            appliedKg: 500,
            hauledKg: 300,
            windrowFeedKg: 400,
            clampLossKg: 0,
          },
        },
        valueAdded: {
          lines: [
            {
              id: 'LINE-1',
              kind: 'cheese',
              installedYearIndex: 0,
              installedDay: 1,
            },
          ],
          batches: [],
        },
      },
    } as unknown as typeof state;
    const context = buildTurnContext({
      session: { ...session, run: { ...session.run, state: patched } },
      sessionView: sessionView('run-ref'),
      turnId: 'turn-1',
      round: 0,
      phase: 'morning',
    });
    expect(context.desks?.manure?.facilities[0]).toMatchObject({
      id: 'MF-1',
      kind: 'pit',
      label: 'Slurry pit',
      fillPct: 80,
      overflowFineCents: 12_000,
      conditionPct: 80,
    });
    expect(context.desks?.manure?.windrows[0]).toMatchObject({
      id: 'W-1',
      stage: 'turning',
      cureTargetDays: 60,
    });
    expect(context.desks?.manure?.massLedger?.filledKg).toBe(8000);
    expect(context.desks?.manure?.pollutionRider).toEqual({
      active: true,
      capCents: 250_000,
      premiumCents: 25_000,
    });
    expect(context.desks?.valueAdded?.lines[0]).toMatchObject({
      id: 'LINE-1',
      kind: 'cheese',
      capacityKgPerDay: 120,
      remainingKg: 120,
      salePriceCentsPerKg: 11_000,
    });
    expect(context.desks?.valueAdded?.lineCatalog.length).toBeGreaterThan(0);
  });

  test('the lender slice projects pledged collateral and lien state', async () => {
    const run = await createRun({ seed: 'desk-lender-projection' });
    const session = createSession(run);
    const state = session.run.state;
    const patched = {
      ...state,
      programsState: {
        applications: ['collateral_pledge:LOT-1'],
        funds: {},
      },
    } as typeof state;
    const context = buildTurnContext({
      session: { ...session, run: { ...session.run, state: patched } },
      sessionView: sessionView('run-ref'),
      turnId: 'turn-1',
      round: 0,
      phase: 'morning',
    });
    expect(context.desks?.lender?.pledgedCollateralIds).toEqual(['LOT-1']);
    expect(context.desks?.lender?.pledgedLots[0]).toMatchObject({
      lotId: 'LOT-1',
      warehouseReceipt: false,
      payoffReady: false,
      lienReleased: false,
    });
    expect(context.desks?.lender?.enforcementActive).toBe(false);
    expect(context.desks?.lender?.nextCovenantCheckDay).toBeGreaterThan(0);
    expect(typeof context.desks?.lender?.advanceCents).toBe('number');
    expect(context.desks?.lender?.enablingTool).toBe('get_lender_status');
  });
});

describe('turn context guard state', () => {
  test('projects identical-failure counts and locks with the clearing phase', async () => {
    const run = await createRun({ seed: 'guard-state-projection' });
    const session = createSession(run);
    session.failureCounts.set('spray_field:args-a', 2);
    session.failureCounts.set('sell_spot:args-b', 3);
    session.lockedCalls.add('sell_spot:args-b');
    const context = buildTurnContext({
      session,
      sessionView: sessionView('run-ref'),
      turnId: 'turn-1',
      round: 0,
      phase: 'morning',
    });
    expect(context.guards?.locks).toEqual([
      {
        tool: 'sell_spot',
        failures: 3,
        locked: true,
        clearingPhase: 'afternoon',
      },
      {
        tool: 'spray_field',
        failures: 2,
        locked: false,
        clearingPhase: 'afternoon',
      },
    ]);
  });
});

describe('turn context spatial projection', () => {
  test('first day publishes requested geometry but no quality or night close', async () => {
    const run = await createRun({ seed: 'spatial-empty' });
    const session = createSession(run);
    const context = buildTurnContext({
      session,
      sessionView: sessionView('run-ref'),
      turnId: 'turn-1',
      round: 0,
      phase: 'morning',
    });
    const field = context.spatial?.fields.find(
      (entry) => entry.fieldId === 'F-001',
    );
    expect(field).toMatchObject({
      requestedCellM: 1,
      widthCells: 200,
      heightCells: 809,
      chunkCells: 64,
    });
    expect(field?.cellM).toBeUndefined();
    expect(field?.qDay).toBeUndefined();
    expect(field?.qDayByZone).toBeUndefined();
    expect(context.spatial?.worldScope).toStartWith('world-');
    expect(context.nightClose).toBeUndefined();
  });

  test('projects world scope, cache version and per-field LOD and zone quality', () => {
    const session = {
      gridWorld: {
        store: new Map([
          [
            'seed::F-001',
            {
              seed: 'seed',
              field: { grid: { fieldId: 'F-001', cells: 1200 } },
              cellM: 5,
              lodWarning: 'LOD guard: estimated 300MB exceeds maxGridMB 256MB',
              lastNightClosed: { yearIndex: 0, day: 9 },
              checksum: 'archive-abc',
            },
          ],
        ]),
        rollupCache: {
          scope: 'world-7',
          version: 4,
          hits: 2,
          misses: 1,
          bumps: 2,
          lastBumpReason: 'zone-commits:2',
          entries: new Map([['F-001:0:moistureMm', { value: 12, version: 4 }]]),
        },
        lastStats: [
          {
            fieldId: 'F-001',
            cellM: 5,
            lodDegraded: true,
            phase: 'night',
            dirtyBefore: 3,
            dirtyClosed: 0,
            chunks: 20,
            cells: 1200,
            qDayByZone: { 'Z-2': 0.41, 'Z-1': 0.821234 },
            nutrientQByZone: {},
            fieldQDay: 0.66,
            checksum: 'tick-checksum',
          },
        ],
      },
      run: {
        state: {
          fields: [],
          workOrders: [],
          gridQuality: {
            fields: {
              'F-002': {
                qDay: 0.5,
                qDayByZone: { 'Z-9': 0.5 },
                yearIndex: 0,
                day: 3,
                checksum: 'settled-9',
              },
            },
          },
        },
      },
    } as unknown as Parameters<typeof spatialView>[0];
    const view = spatialView(session);
    expect(view?.worldScope).toBe('world-7');
    expect(view?.cacheVersion).toBe(4);
    expect(view?.cacheBumps).toBe(2);
    expect(view?.lastBumpReason).toBe('zone-commits:2');
    const f1 = view?.fields.find((field) => field.fieldId === 'F-001');
    expect(f1).toMatchObject({
      cellM: 5,
      cells: 1200,
      chunks: 20,
      lodDegraded: true,
      lodPhase: 'night',
      qDay: 0.66,
      checksum: 'archive-abc',
      lastNightClosed: { yearIndex: 0, day: 9 },
    });
    expect(f1?.lodWarning).toContain('LOD guard');
    expect(f1?.qDayByZone).toEqual({ 'Z-1': 0.821, 'Z-2': 0.41 });
    const f2 = view?.fields.find((field) => field.fieldId === 'F-002');
    expect(f2).toMatchObject({
      qDay: 0.5,
      qDayByZone: { 'Z-9': 0.5 },
      checksum: 'settled-9',
      lastNightClosed: { yearIndex: 0, day: 3 },
    });
    expect(f2?.cellM).toBeUndefined();
    expect(view?.fields.map((field) => field.fieldId)).toEqual([
      'F-001',
      'F-002',
    ]);
  });

  test('projects strip geometry, layer means, close stats and the world inventory', () => {
    const cells = 100;
    const field = {
      grid: {
        fieldId: 'F-001',
        rows: 10,
        cols: 10,
        cells,
        chunks: 1,
      },
      layers: Object.fromEntries(
        [
          'nitrogenKgHa',
          'phosphorusKgHa',
          'potassiumKgHa',
          'ph',
          'organicMatterPct',
          'moistureMm',
          'compaction01',
          'emergence01',
          'gddAccum',
          'sprayDeposit',
          'weedSeedbank01',
          'damage01',
          'qWater',
          'qNutrient',
          'qThermal',
          'qPest',
          'qPhysical',
          'qManagement',
        ].map((name) => [name, new Float32Array(cells).fill(0.5)]),
      ),
      runningDayQ: Object.fromEntries(
        ['water', 'nutrient', 'thermal', 'pest', 'physical', 'management'].map(
          (name) => [name, new Float32Array(cells)],
        ),
      ),
      tickWeight: new Float32Array(cells),
      tickWeightThermal: new Float32Array(cells),
      qDay: new Float32Array(cells).fill(1),
    };
    const session = {
      gridWorld: {
        store: new Map([
          [
            'seed::F-001',
            {
              seed: 'seed',
              field,
              cellM: 5,
              lodWarning: null,
              lastNightClosed: { yearIndex: 0, day: 9 },
              checksum: 'archive-abc',
            },
          ],
        ]),
        rollupCache: {
          scope: 'world-7',
          version: 4,
          hits: 0,
          misses: 0,
          bumps: 0,
          lastBumpReason: null,
          entries: new Map(),
        },
        lastStats: [
          {
            fieldId: 'F-001',
            cellM: 5,
            lodDegraded: false,
            phase: 'night',
            dirtyBefore: 1,
            dirtyClosed: 1,
            chunks: 1,
            cells,
            qDayByZone: { 'Z-1': 0.8, 'Z-2': 0.4 },
            nutrientQByZone: { 'Z-1': 0.72, 'Z-2': 0.9 },
            fieldQDay: 0.66,
            checksum: 'tick-checksum',
          },
        ],
      },
      run: {
        state: {
          workOrders: [],
          fields: [
            {
              id: 'F-001',
              acres: 10,
              gridRef: {
                cellM: 5,
                widthCells: 10,
                heightCells: 10,
                chunkCells: 64,
              },
              zones: [
                { id: 'Z-1', acres: 6 },
                { id: 'Z-2', acres: 3 },
                { id: 'Z-3', acres: 0 },
              ],
            },
          ],
          gridQuality: {
            fields: {
              'F-001': {
                qDay: 0.5,
                qDayByZone: { 'Z-1': 0.7 },
                yearIndex: 0,
                day: 9,
                checksum: 'settled-9',
              },
            },
          },
        },
      },
    } as unknown as Parameters<typeof spatialView>[0];
    const view = spatialView(session);
    const f1 = view?.fields.find((entry) => entry.fieldId === 'F-001');
    expect(f1?.strips).toEqual([
      {
        zoneId: 'Z-1',
        acres: 6,
        sharePct: 60,
        rows: 6,
        cells: 60,
        strips: [{ startRow: 0, startCol: 0, rows: 6, cols: 10 }],
        neutral: false,
      },
      {
        zoneId: 'Z-2',
        acres: 3,
        sharePct: 30,
        rows: 3,
        cells: 30,
        strips: [{ startRow: 6, startCol: 0, rows: 3, cols: 10 }],
        neutral: false,
      },
      {
        zoneId: 'Z-3',
        acres: 0,
        sharePct: 0,
        rows: 0,
        cells: 0,
        strips: [],
        neutral: true,
      },
    ]);
    expect(f1?.headlandRows).toBe(1);
    expect(f1?.headlandCells).toBe(10);
    expect(f1?.fieldCells).toBe(100);
    expect(f1?.stripsReconcile).toBe(true);
    expect(f1?.lastTickPhase).toBe('night');
    expect(f1?.closedChunks).toBe(1);
    expect(f1?.qualitySource).toBe('settled');
    expect(f1?.nutrientQByZone).toEqual({ 'Z-1': 0.72, 'Z-2': 0.9 });
    expect(f1?.layerMeans?.['moistureMm']).toBe(0.5);
    expect(f1?.layerRanges?.['moistureMm']).toEqual({
      min: 0.5,
      mean: 0.5,
      max: 0.5,
    });
    expect(f1?.estimateMB).toBeCloseTo(0.011, 3);
    expect(view?.liveChecksum).toBeDefined();
    expect(view?.checksumCovers).toContain(
      '18 named layers + 6 quality channels',
    );
    expect(view?.layers).toHaveLength(24);
    expect(view?.layers?.[0]).toEqual({
      name: 'nitrogenKgHa',
      channel: false,
      unit: 'kg/ha',
      status: 'advanced',
    });
    expect(
      view?.layers?.find((layer) => layer.name === 'emergence01'),
    ).toMatchObject({
      unit: '0-1',
      status: 'seed only',
    });
    expect(view?.layers?.find((layer) => layer.name === 'water')).toMatchObject(
      {
        channel: true,
        channelId: 'water',
        unit: '0-1',
      },
    );
    expect(view?.namedLayers).toBe(24);
    expect(view?.estimateLayers).toBe(29);
    expect(view?.qualityChannels?.[0]).toEqual({
      id: 'water',
      layer: 'qWater',
      weight: 0.25,
    });
    expect(view?.coverageCaps).toEqual({
      runCap: 512,
      cellCap: 100_000,
    });
    expect(view?.burnThresholds?.length).toBeGreaterThan(0);
  });

  test('night close copies the engine day result and keeps absent rows absent', () => {
    const view = nightCloseView({
      yearIndex: 0,
      day: 4,
      postingCount: 2,
      revenueCents: 50_000,
      expensesCents: 12_000,
      netCents: 38_000,
      events: [
        { id: 'E-1', name: 'Cold snap', phase: 'night', severity: 'high' },
      ],
      notices: [
        {
          id: 'N-1',
          code: 'FROST',
          message: 'Frost tonight',
          day: 3,
          yearIndex: 0,
          phase: 'night',
          enablingTool: 'get_weather_forecast',
        },
      ],
      completedWorkOrders: [
        { id: 'WO-1', operation: 'harvest', fieldId: 'F-001', acres: 12 },
      ],
      failedWorkOrders: [
        { id: 'WO-2', operation: 'spray', fieldId: 'F-001', reason: 'wind' },
      ],
    });
    expect(view).toMatchObject({
      day: 4,
      postingCount: 2,
      netCents: 38_000,
      completedWorkOrders: [
        { id: 'WO-1', operation: 'harvest', fieldId: 'F-001', acres: 12 },
      ],
      failedWorkOrders: [
        { id: 'WO-2', operation: 'spray', fieldId: 'F-001', reason: 'wind' },
      ],
    });
    expect(view?.notices[0]).toMatchObject({
      id: 'N-1',
      enablingTool: 'get_weather_forecast',
    });
    expect(view?.events[0]).toEqual({
      id: 'E-1',
      name: 'Cold snap',
      phase: 'night',
      severity: 'high',
    });
    expect(view?.cancelledWorkOrders).toBeUndefined();
    expect(view?.dueYesterday).toBeUndefined();
    expect(nightCloseView({})).toBeUndefined();
  });
});

describe('information desk town board projection', () => {
  test('carries seeded rumour rows with bands but no seeded draw', async () => {
    const run = await createRun({ seed: 'town-board-desk' });
    const session = createSession(run);
    const context = buildTurnContext({
      session,
      sessionView: sessionView('run-ref'),
      turnId: 'turn-1',
      round: 0,
      phase: 'morning',
    });
    const information = context.desks?.information as
      | Record<string, unknown>
      | undefined;
    expect(information).toBeDefined();
    const rumours = information?.['rumours'];
    expect(Array.isArray(rumours)).toBe(true);
    if (!Array.isArray(rumours) || rumours.length === 0) {
      throw new Error('town board has no rumour rows');
    }
    for (const raw of rumours) {
      const row = raw as Record<string, unknown>;
      expect(typeof row['sourceTag']).toBe('string');
      expect(typeof row['reliability']).toBe('number');
      expect(row['calibratedReliability']).toBe(row['reliability']);
      expect(row['trackRecord']).toBe('not-recorded');
      expect(row['evidenceStrength']).toBeUndefined();
      expect(row['confidence']).toBeUndefined();
    }
    expect(JSON.stringify(information)).not.toContain('"seed"');
  });
});

describe('business desk projections', () => {
  function contextFor(
    session: ReturnType<typeof createSession>,
    state: typeof session.run.state,
  ) {
    return buildTurnContext({
      session: { ...session, run: { ...session.run, state } },
      sessionView: sessionView('run-ref'),
      turnId: 'turn-1',
      round: 0,
      phase: 'morning',
    });
  }
  test('infrastructure, land enterprise and farm plan project typed slices', async () => {
    const run = await createRun({ seed: 'business-desk-projection' });
    const session = createSession(run);
    const state = session.run.state;
    const patched = {
      ...state,
      extendedSystems: {
        ...state.extendedSystems,
        power: {
          gridUp: true,
          generatorKw: 40,
          generatorFuelL: 120,
          autoTransfer: true,
          outageDaysRemaining: 0,
        },
        farmPlan: {
          plans: [
            {
              id: 'PLAN-1',
              yearIndex: state.clock.yearIndex,
              filedYearIndex: state.clock.yearIndex,
              filedDay: 3,
              plannedRevenueCents: 90_000_00,
              plannedExpenseCents: 60_000_00,
              capitalIntentCents: 5_000_00,
              acreageByEnterprise: { corn: 120, pasture: 40 },
              note: 'first filing',
            },
          ],
        },
        landEnterprises: {
          enrollments: [
            {
              id: 'LAND-1',
              kind: 'hunting_lease',
              fieldId: state.fields[0]?.id ?? 'F-1',
              acres: 30,
              enrolledYearIndex: 0,
              enrolledDay: 1,
              annualPaymentCents: 75_000,
              expiresYearIndex: 3,
              duties: [
                {
                  code: 'safety_walk',
                  dueYearIndex: 0,
                  dueDay: 90,
                  breached: false,
                },
              ],
            },
          ],
        },
      },
      negotiation: {
        sessions: [
          {
            id: 'N-1',
            counterpartyId: 'landlord-1',
            counterpartyKind: 'landlord',
            subjectKind: 'lease',
            status: 'open',
            openedYearIndex: 0,
            openedDay: 30,
            maxRounds: 4,
            reservationPriceCents: 4321,
            relationshipScore: 64,
            relationshipFactor: 0.9,
            offers: [
              {
                round: 1,
                by: 'farmer',
                priceCents: 4000,
                yearIndex: 0,
                day: 30,
              },
            ],
          },
        ],
      },
    } as unknown as typeof state;
    const context = contextFor(session, patched);
    const infrastructure = context.desks?.infrastructure;
    expect(infrastructure).toBeDefined();
    expect(infrastructure?.power?.gridUp).toBe(true);
    expect(infrastructure?.power?.generatorFuelL).toBe(120);
    expect(infrastructure?.power?.generatorReserveHours).toBeGreaterThanOrEqual(
      0,
    );
    expect(typeof infrastructure?.automation?.totalLoadKw).toBe('number');
    expect(infrastructure?.automation?.assets).toBeDefined();
    expect(infrastructure?.winterisation.deadlineDay).toBeGreaterThan(0);
    expect(
      infrastructure?.perimeter.theftExposureFactor,
    ).toBeGreaterThanOrEqual(1);
    expect(typeof infrastructure?.derived?.pastureAcres).toBe('number');
    expect(Array.isArray(infrastructure?.assetWatch)).toBe(true);
    const land = context.desks?.landEnterprise;
    expect(land?.enrollments[0]).toMatchObject({
      id: 'LAND-1',
      kind: 'hunting_lease',
      annualPaymentCents: 75_000,
    });
    expect(land?.enrollments[0]?.duties[0]?.code).toBe('safety_walk');
    expect(land?.bands.length).toBeGreaterThan(0);
    expect(land?.validKinds).toContain('hunting_lease');
    const plan = context.desks?.farmPlan;
    expect(plan).toMatchObject({
      id: 'PLAN-1',
      plannedRevenueCents: 90_000_00,
      enablingTool: 'get_farm_plan_status',
      varianceEnablingTool: 'get_farm_plan_variance',
    });
    expect(plan?.acreageByEnterprise).toEqual([
      { enterpriseId: 'corn', acres: 120 },
      { enterpriseId: 'pasture', acres: 40 },
    ]);
    const negotiation = context.desks?.negotiation;
    expect(negotiation?.sessions[0]).toMatchObject({
      id: 'N-1',
      relationshipFactor: 0.9,
      enablingTool: 'get_negotiation_status',
    });
    expect(negotiation?.unpublished?.[0]?.field).toBe('reservationPriceCents');
    expect(JSON.stringify(negotiation)).not.toContain('4321');
  });

  test('custom hire offers project with standing and the remaining cap', async () => {
    const run = await createRun({ seed: 'custom-hire-projection' });
    const session = createSession(run);
    const state = session.run.state;
    const patched = {
      ...state,
      neighbours: [],
      programsState: {
        ...state.programsState,
        applications: [
          ...(state.programsState?.applications ?? []),
          'custom_offer:OFF-1:5000:10:1',
        ],
      },
    } as unknown as typeof state;
    const context = contextFor(session, patched);
    const customHire = context.desks?.sales?.customHire;
    expect(
      customHire?.offers.find((offer) => offer.offerId === 'OFF-1'),
    ).toMatchObject({
      offerId: 'OFF-1',
      rateCents: 5000,
      units: 10,
      licenceRequired: true,
      enablingTool: 'record_ancillary_income',
    });
    expect(customHire?.enablingTool).toBe('post_custom_offer');
    expect(typeof customHire?.buyerStanding).toBe('number');
    expect(
      customHire?.capCents === null || typeof customHire?.capCents === 'number',
    ).toBe(true);
  });
});

describe('sprayer hygiene and seed desk projections', () => {
  function contextFor(
    session: ReturnType<typeof createSession>,
    state: typeof session.run.state,
  ) {
    return buildTurnContext({
      session: { ...session, run: { ...session.run, state } },
      sessionView: sessionView('run-ref'),
      turnId: 'turn-1',
      round: 0,
      phase: 'morning',
    });
  }

  test('sprayer hygiene projects residue, storage, notices, rinsate and engine costs', async () => {
    const run = await createRun({ seed: 'sprayer-hygiene-projection' });
    const session = createSession(run);
    const state = session.run.state;
    const machineId = state.machinery.machines[0]?.machineId ?? 'M-1';
    const fieldId = state.fields[0]?.id ?? 'F-1';
    const patched = {
      ...state,
      extendedSystems: {
        ...state.extendedSystems,
        sprayerHygiene: {
          machines: [
            {
              machineId,
              residueProductId: 'herbicide-grass',
              residueMode: 'grass',
              loggedYearIndex: 0,
              loggedDay: 1,
              lastCleanoutYearIndex: 0,
              lastCleanoutDay: 0,
            },
          ],
          rinsate: [
            {
              id: 'RINSE-1',
              machineId,
              yearIndex: 0,
              day: 1,
              legal: false,
              detected: true,
              costCents: 0,
              fineCents: 25_000,
            },
          ],
          notices: [
            {
              id: 'POLL-1',
              fieldId,
              apiaryId: 'A-1',
              yearIndex: 0,
              day: 1,
            },
          ],
          storage: [
            {
              productId: 'herbicide-grass',
              quantityL: 20,
              expiryYearIndex: 0,
              expiryDay: 10,
              storedYearIndex: 0,
              storedDay: 1,
            },
          ],
          contaminationByField: { [fieldId]: 0.1 },
          contaminationByMachine: { [machineId]: { [fieldId]: 0.1 } },
          boomSpills: [
            {
              id: 'SPILL-1',
              machineId,
              fieldId,
              yearIndex: 0,
              day: 2,
              contained: false,
            },
          ],
        },
      },
    } as unknown as typeof state;
    const context = contextFor(session, patched);
    const sprayer = context.desks?.sprayerHygiene;
    expect(sprayer).toBeDefined();
    expect(sprayer?.machines[0]).toMatchObject({
      machineId,
      residueProductId: 'herbicide-grass',
      residueMode: 'grass',
      lastCleanoutDay: 0,
    });
    expect(sprayer?.cleanoutCostCents).toBeGreaterThan(0);
    expect(sprayer?.rinsateDisposalCostCents).toBeGreaterThan(0);
    expect(sprayer?.illegalRinsateFineCents).toBeGreaterThan(0);
    expect(sprayer?.rinsateDetectionProbability).toBeGreaterThan(0);
    expect(sprayer?.noticeValidDays).toBeGreaterThan(0);
    const today = state.clock.yearIndex * 365 + state.clock.day;
    expect(sprayer?.storage[0]).toMatchObject({
      productId: 'herbicide-grass',
      quantityL: 20,
      daysToExpiry: 10 - today,
      expired: today > 10,
    });
    expect(sprayer?.storage[0]?.efficacy).toBeGreaterThan(0);
    expect(sprayer?.notices[0]?.daysRemaining).toBeLessThanOrEqual(
      sprayer?.noticeValidDays ?? 0,
    );
    expect(sprayer?.rinsate[0]).toMatchObject({
      legal: false,
      detected: true,
      fineCents: 25_000,
    });
    expect(sprayer?.contamination.some((row) => row.efficacyDebit > 0)).toBe(
      true,
    );
    expect(sprayer?.boomSpills[0]?.contained).toBe(false);
    expect(sprayer?.unpublished.length).toBeGreaterThan(0);
    expect(sprayer?.enablingTool).toBe('manage_sprayer');
    expect(sprayer?.labelCheck?.enablingTool).toBe('get_spray_stop_status');
    expect(Array.isArray(sprayer?.labelCheck?.reasons)).toBe(true);
  });

  test('the seed board reads lot identity, purity gates and saved-seed holds', async () => {
    const run = await createRun({ seed: 'seed-desk-projection' });
    const session = createSession(run);
    const state = session.run.state;
    const lotId = 'LOT-SEED-1';
    const patched = {
      ...state,
      inventory: [
        ...state.inventory,
        {
          id: lotId,
          productId: 'seed-corn',
          quantity: 100,
          unit: 'bu',
          valueCents: 250_000,
          seedLotId: lotId,
          seedLot: {
            lotKey: 'SEED-KEY-1',
            purity: 0.98,
            germinationPct: 95,
            certified: true,
            traitLicensed: false,
          },
          specialtyIdentity: {
            programmeId: 'ip_corn',
            approvedSkuId: 'seed-corn',
            variety: 'Pioneer 1234',
            varietyApproved: true,
            isolationDistanceM: 180,
            isolationRequiredM: 200,
            refugeAcres: 8,
            refugeTotalAcres: 100,
            offTypePct: 0.02,
            cleanoutHoursLogged: 2,
            cleanoutHoursRequired: 4,
            sampledYearIndex: 0,
            sampledDay: 5,
            licensingReceipt: `seed_receipt:${lotId}`,
          },
        },
      ],
    } as unknown as typeof state;
    const context = contextFor(session, patched);
    const seed = context.desks?.seed;
    expect(seed).toBeDefined();
    const lot = seed?.lots.find((row) => row.lotId === lotId);
    expect(lot).toMatchObject({
      productId: 'seed-corn',
      purity: 0.98,
      approvedSkuId: 'seed-corn',
      skuApproved: true,
      variety: 'Pioneer 1234',
      varietyApproved: true,
      isolationMeasuredM: 180,
      isolationRequiredM: 200,
      isolationMet: false,
      savedSeed: true,
      stewardshipBlocked: true,
      fineCents: 50_000,
      licensingReceipt: `seed_receipt:${lotId}`,
    });
    expect(lot?.refugeMet).toBe(false);
    expect(lot?.offTypeMet).toBe(true);
    expect(seed?.savedSeedHolds).toBeGreaterThanOrEqual(1);
    expect(seed?.purityBreaches).toBeGreaterThanOrEqual(1);
    expect(seed?.unpublished.map((row) => row.field)).toContain(
      'Seed ticket lines',
    );
    expect(seed?.enablingTool).toBe('relicense_seed');
  });
});

describe('pasture and grazing lease projection', () => {
  function contextFor(
    session: ReturnType<typeof createSession>,
    state: typeof session.run.state,
  ) {
    return buildTurnContext({
      session: { ...session, run: { ...session.run, state } },
      sessionView: sessionView('run-ref'),
      turnId: 'turn-1',
      round: 0,
      phase: 'morning',
    });
  }

  test('projects lease terms, rent, duty and grazing capacity', async () => {
    const run = await createRun({ seed: 'pasture-lease-projection' });
    const session = createSession(run);
    const state = session.run.state;
    const fieldId = state.fields[0]?.id ?? 'F-1';
    const patched = {
      ...state,
      fields: state.fields.map((field, index) =>
        index === 0 ? { ...field, pastureAcres: 40, forageKgHa: 1200 } : field,
      ),
      leases: {
        ...(state.leases ?? {}),
        agreements: [
          {
            leaseId: 'PASTURE-1',
            acres: 40,
            annualRentCents: 200_000,
            installments: [100_000, 100_000],
            noticeDay: 185,
            renewalDay: 185,
            terminated: false,
            structure: 'grazing',
            basis: 'per_aum',
            animalUnitMonths: 20,
            rateCentsPerAum: 10_000,
            pastureFieldId: fieldId,
            landlordId: 'L-1',
            source: 'negotiated',
            conservationRestriction: {
              code: 'CRP_DUTY',
              noticeDay: 120,
              clawbackCents: 50_000,
            },
          },
        ],
      },
    } as unknown as typeof state;
    const context = contextFor(session, patched);
    const pasture = context.desks?.pasture;
    expect(pasture).toBeDefined();
    expect(pasture?.pastureAcres).toBe(40);
    expect(pasture?.acresPerAum).toBeGreaterThan(0);
    expect(pasture?.grazingCapacityAum).toBe(
      Math.floor(40 / (pasture?.acresPerAum ?? 1)),
    );
    expect(pasture?.leases[0]).toMatchObject({
      leaseId: 'PASTURE-1',
      acres: 40,
      annualRentCents: 200_000,
      annualRentCentsPerAcre: 5_000,
      structure: 'grazing',
      basis: 'per_aum',
      animalUnitMonths: 20,
      rateCentsPerAum: 10_000,
      pastureFieldId: fieldId,
      landlordId: 'L-1',
      source: 'negotiated',
      noticeDay: 185,
      renewalDay: 185,
      terminated: false,
      conservationCode: 'CRP_DUTY',
      conservationNoticeDay: 120,
      conservationClawbackCents: 50_000,
    });
    expect(pasture?.leases[0]?.installments).toEqual([100_000, 100_000]);
  });
});

describe('nursery and incident desk projection', () => {
  function contextFor(
    session: ReturnType<typeof createSession>,
    state: typeof session.run.state,
  ) {
    return buildTurnContext({
      session: { ...session, run: { ...session.run, state } },
      sessionView: sessionView('run-ref'),
      turnId: 'turn-1',
      round: 0,
      phase: 'morning',
    });
  }

  test('projects nursery batches with the engine night-cold estimate', async () => {
    const run = await createRun({ seed: 'nursery-projection' });
    const session = createSession(run);
    const state = session.run.state;
    const fieldId = state.fields[0]?.id ?? 'F-1';
    const patched = {
      ...state,
      extendedSystems: {
        ...state.extendedSystems,
        transplants: {
          batches: [
            {
              id: 'TRANS-0-1',
              fieldId,
              cropId: 'pumpkin',
              cells: 100,
              readyYearIndex: state.clock.yearIndex,
              readyDay: Math.max(1, state.clock.day - 1),
              readyThroughYearIndex: state.clock.yearIndex,
              readyThroughDay: Math.min(365, state.clock.day + 20),
              healthPct: 96,
            },
          ],
        },
      },
    } as typeof state;
    const context = contextFor(session, patched);
    const nursery = context.desks?.transplants;
    expect(nursery?.batchCount).toBe(1);
    expect(nursery?.readyBatches).toBe(1);
    expect(typeof nursery?.nightMinC).toBe('number');
    expect(nursery?.establishmentBasis).toContain('estimate');
    expect(nursery?.batches[0]).toMatchObject({
      batchId: 'TRANS-0-1',
      cropId: 'pumpkin',
      readyNow: true,
      healthPct: 96,
    });
    expect(nursery?.batches[0]?.expectedEstablishmentPct).toBeGreaterThan(0);
    expect(nursery?.batches[0]?.expectedEstablishmentPct).toBeLessThanOrEqual(
      100,
    );
    expect(nursery?.batches[0]?.frostBasis).toContain('open-ground');
    const forecast = nursery?.batches[0]?.windowForecast ?? [];
    expect(forecast.length).toBeGreaterThan(1);
    expect(forecast[0]).toMatchObject({ dayOffset: 0 });
    expect(forecast[0]?.expectedEstablishmentPct).toBe(
      nursery?.batches[0]?.expectedEstablishmentPct,
    );
  });

  test('projects incident attribution and response costs from the playbook', async () => {
    const run = await createRun({ seed: 'incident-projection' });
    const session = createSession(run);
    const state = session.run.state;
    const patched = {
      ...state,
      extendedSystems: {
        ...state.extendedSystems,
        incidents: [
          {
            id: 'INC-0-9-1',
            kind: 'flood',
            openedYearIndex: state.clock.yearIndex,
            openedDay: Math.max(1, state.clock.day - 1),
            status: 'open',
            actions: [],
            lossPosted: false,
            severity: 'high',
            eventId: 'EV-FLOOD-1',
          },
        ],
      },
    } as typeof state;
    const context = contextFor(session, patched);
    const incident = context.desks?.incidents?.[0];
    expect(incident).toMatchObject({
      id: 'INC-0-9-1',
      kind: 'flood',
      severity: 'high',
      eventId: 'EV-FLOOD-1',
      lateResponse: false,
    });
    expect(incident?.remainingActions).toEqual([
      'move_machinery',
      'sandbag',
      'pump',
    ]);
    expect(incident?.remainingActionOptions?.[0]).toMatchObject({
      id: 'move_machinery',
      costCents: 3500,
    });
  });
});

describe('cure, clamp, grade and premium desk pass-throughs', () => {
  function contextFor(
    session: ReturnType<typeof createSession>,
    state: typeof session.run.state,
  ) {
    return buildTurnContext({
      session: { ...session, run: { ...session.run, state } },
      sessionView: sessionView('run-ref'),
      turnId: 'turn-1',
      round: 0,
      phase: 'morning',
    });
  }
  interface RawObservation {
    readonly v6: {
      readonly rootLotQuality: readonly {
        readonly sugarPct: number;
        readonly tarePct: number;
        readonly storageLossPct: number;
      }[];
      readonly rootHolding: readonly {
        readonly id: string;
        readonly message: string;
        readonly severity: string;
        readonly enablingTool: string;
      }[];
    };
    readonly welfareCertification: {
      readonly premiumPct: number;
      readonly herds: readonly { readonly premiumMultiplier: number }[];
    };
    readonly herds: readonly {
      readonly id: string;
      readonly withdrawal: { readonly ticksRemaining: number };
    }[];
    readonly fields: readonly {
      readonly id: string;
      readonly runoffPKgHa?: number;
      readonly runoffKKgHa?: number;
      readonly leachingKgHa?: number;
      readonly beneficialReleases: readonly {
        readonly targetPestIds: readonly string[];
        readonly daysRemaining: number;
        readonly suppression: number;
      }[];
      readonly weatherOutlook: {
        readonly settled: {
          readonly tMinC: number;
          readonly tMaxC: number;
          readonly precipMm: number;
          readonly relativeHumidityPct: number;
        };
      };
    }[];
  }
  const rawObservation = (
    context: ReturnType<typeof buildTurnContext>,
  ): RawObservation => context.observation as RawObservation;

  test('storage desk carries the cure clock and the root clamp clock', async () => {
    const run = await createRun({ seed: 'desk-root-clamp' });
    const session = createSession(run);
    const state = session.run.state;
    const rootLot = {
      ...state.inventory[0],
      id: 'ROOT-1',
      productId: 'potato',
      quantity: 100,
      unit: 'cwt',
      storageStructureId: 'barn',
      grade: 'A',
      storageQuality: {
        handlingClass: 'root',
        cropId: 'potato',
        storedYearIndex: 0,
        storedDay: 1,
        curingDays: 7,
        storability: 90,
        storageLossPct: 0.02,
        clampHoldDays: 20,
        clampCondition: 'protected',
        sugarContentPct: 0.12,
        tarePct: 0.07,
      },
    };
    const patched = {
      ...state,
      clock: { ...state.clock, day: 40 },
      inventory: [...state.inventory, rootLot],
    } as unknown as typeof state;
    const context = contextFor(session, patched);
    const raw = rawObservation(context);
    const storage = context.desks?.storage;
    expect(
      storage?.lots.find((lot) => lot.lotId === 'ROOT-1')?.curingDays,
    ).toBe(7);
    const root = storage?.rootLots?.[0];
    expect(root).toMatchObject({
      id: 'ROOT-1',
      cropId: 'potato',
      grade: 'A',
      clampDays: 39,
      clampHoldDays: 20,
      frostProtected: true,
    });
    // The clamp numbers are the engine's, byte for byte.
    expect(root?.sugarPct).toBe(raw.v6.rootLotQuality[0]!.sugarPct);
    expect(root?.tarePct).toBe(raw.v6.rootLotQuality[0]!.tarePct);
    expect(root?.storageLossPct).toBe(raw.v6.rootLotQuality[0]!.storageLossPct);
    expect(storage?.clampAlerts?.[0]).toMatchObject({
      id: 'clamp-overrun:ROOT-1',
      code: 'CLAMP_HOLD_EXCEEDED',
      clampDays: 39,
    });
    // The catalog holding-window alert is the engine's own row, not a copy.
    expect(storage?.rootHoldingAlerts?.[0]).toMatchObject({
      id: raw.v6.rootHolding[0]!.id,
      message: raw.v6.rootHolding[0]!.message,
      severity: raw.v6.rootHolding[0]!.severity,
      enablingTool: raw.v6.rootHolding[0]!.enablingTool,
    });
  });

  test('quality desk passes through grades, premiums and withdrawal clocks', async () => {
    const run = await createRun({ seed: 'desk-quality-premium' });
    const session = createSession(run);
    const state = session.run.state;
    const herdId = state.livestock[0]!.id;
    const patched = {
      ...state,
      livestock: state.livestock.map((herd, index) =>
        index === 0
          ? {
              ...herd,
              availableEggs: 9,
              treatments: [
                ...(herd.treatments ?? []),
                {
                  id: 'TR-1',
                  groupId: herd.id,
                  product: 'antibiotic',
                  startedTick: state.clock.ticks,
                  withdrawalTicks: 24,
                },
              ],
            }
          : herd,
      ),
    } as unknown as typeof state;
    const context = contextFor(session, patched);
    const raw = rawObservation(context);
    const quality = context.desks?.quality;
    expect(quality?.welfare?.premiumPct).toBe(
      raw.welfareCertification.premiumPct,
    );
    expect(quality?.welfare?.herds?.[0]?.premiumMultiplier).toBe(
      raw.welfareCertification.herds[0]!.premiumMultiplier,
    );
    const rawHerd = raw.herds.find((herd) => herd.id === herdId);
    expect(quality?.eggs[0]).toMatchObject({
      herdId,
      availableEggs: 9,
    });
    // The withdrawal clock is the herd row's engine countdown, not a copy.
    expect(quality?.eggs[0]?.withdrawalTicks).toBe(
      rawHerd?.withdrawal.ticksRemaining,
    );
    expect(quality?.eggs[0]?.withdrawalTicks).toBeGreaterThan(0);
    expect(quality?.enablingTool).toBe('get_food_safety_status');
  });

  test('poultry desk carries the engine next actions and flock readouts', async () => {
    const run = await createRun({ seed: 'desk-poultry' });
    const session = createSession(run);
    const context = contextFor(session, session.run.state);
    const poultry = context.desks?.poultry;
    expect(poultry?.nextActions[0]?.id).toBe(
      context.poultryNextActions?.[0]?.id,
    );
    expect(poultry?.nextActions[0]?.enablingTool).toBe(
      context.poultryNextActions?.[0]?.enablingTool,
    );
    const flock = poultry?.flocks[0];
    expect(flock?.herdId).toBe(context.herds[0]?.id);
    expect(flock?.speciesId).toBe('layer');
    expect(flock?.flock).toBeDefined();
    expect(flock?.eggLay).toBeDefined();
    expect(Array.isArray(flock?.batches)).toBe(true);
  });

  test('beneficials desk carries active releases with engine suppression', async () => {
    const run = await createRun({ seed: 'desk-beneficials' });
    const session = createSession(run);
    const state = session.run.state;
    const patched = {
      ...state,
      fields: [
        {
          ...state.fields[0],
          beneficials: [
            {
              id: 'BR-1',
              beneficialId: 'lacewing',
              releasedYearIndex: 0,
              releasedDay: 1,
              untilDay: 10,
            },
          ],
        },
        ...state.fields.slice(1),
      ],
    } as unknown as typeof state;
    const context = contextFor(session, patched);
    const rawField = rawObservation(context).fields[0]!;
    const release = context.desks?.beneficials?.releases?.[0];
    expect(release).toMatchObject({
      fieldId: rawField.id,
      id: 'BR-1',
      beneficialId: 'lacewing',
      enablingTool: 'release_beneficials',
    });
    expect(release?.targetPestIds).toEqual(
      rawField.beneficialReleases[0]!.targetPestIds,
    );
    expect(release?.daysRemaining).toBe(
      rawField.beneficialReleases[0]!.daysRemaining,
    );
    expect(release?.suppression).toBe(
      rawField.beneficialReleases[0]!.suppression,
    );
  });

  test('crop and weather desks pass through runoff and field outlook rows', async () => {
    const run = await createRun({ seed: 'desk-field-readouts' });
    const session = createSession(run);
    const context = contextFor(session, session.run.state);
    const rawField = rawObservation(context).fields[0]!;
    expect(context.desks?.crop?.soilBalance?.[0]).toMatchObject({
      fieldId: rawField.id,
      runoffPKgHa: rawField.runoffPKgHa,
      runoffKKgHa: rawField.runoffKKgHa,
      leachingKgHa: rawField.leachingKgHa,
    });
    const outlook = context.desks?.weather?.fieldOutlooks?.[0];
    expect(outlook?.fieldId).toBe(rawField.id);
    expect(outlook?.settled).toEqual(rawField.weatherOutlook.settled);
    expect(outlook?.forecast.basis).toBe('advisory-forecast');
    expect(outlook?.forecast.settlementInput).toBe(false);
    expect(context.desks?.weather?.today).toEqual(context.weather.today);
  });

  test('competitor desk carries the engine arena summary', async () => {
    const run = await createRun({ seed: 'desk-arena' });
    const session = createSession(run);
    const context = contextFor(session, session.run.state);
    expect(context.desks?.competitors).toEqual(
      competitorArenaSummary(session.run.state.competitors),
    );
  });
});

describe('second projection pass', () => {
  function contextFor(
    session: ReturnType<typeof createSession>,
    state: typeof session.run.state = session.run.state,
  ) {
    return buildTurnContext({
      session: { ...session, run: { ...session.run, state } },
      sessionView: sessionView('run-ref'),
      turnId: 'turn-1',
      round: 0,
      phase: 'morning',
    });
  }

  test('basis chips separate settlement inputs from advisory projections', async () => {
    const run = await createRun({ seed: 'basis-chips' });
    const context = contextFor(createSession(run));
    expect(context.basis?.settlement?.basis).toBe('persisted-settlement-input');
    expect(context.basis?.settlement?.projectionsExcludedFromSettlement).toBe(
      true,
    );
    expect(Array.isArray(context.basis?.settlement?.persistedIds)).toBe(true);
    expect(Array.isArray(context.basis?.settlement?.forecastIds)).toBe(true);
    expect(context.basis?.advisory?.basis).toBe('advisory-projection');
    expect(context.basis?.advisory?.settlementInput).toBe(false);
    expect(context.basis?.advisory?.note.length).toBeGreaterThan(0);
    expect(context.basis?.advisory?.fieldIds.length).toBeLessThanOrEqual(40);
    expect(context.basis?.advisory?.herdIds.length).toBeLessThanOrEqual(40);
  });

  test('v6 desks project calibration, upkeep, security, rotation, storage and feed', async () => {
    const run = await createRun({ seed: 'second-pass' });
    const context = contextFor(createSession(run));
    expect(context.desks?.market?.forecastCalibration).toMatchObject({
      basis: 'advisory-forecast',
      settlementInput: false,
      enablingTool: 'get_forecast_calibration',
    });
    expect(
      context.desks?.market?.forecastCalibration?.subjects.length,
    ).toBeLessThanOrEqual(40);
    expect(context.desks?.infrastructure?.upkeep?.enablingTool).toBe(
      'get_upkeep',
    );
    expect(context.desks?.infrastructure?.security).toMatchObject({
      coverageLost: false,
      enablingTool: 'service_automation',
    });
    expect(context.desks?.crop?.rotation?.enablingTool).toBe(
      'get_field_status',
    );
    expect(context.desks?.crop?.rotation?.fieldCount).toBeGreaterThan(0);
    expect(context.desks?.crop?.rotation?.crops.length).toBeLessThanOrEqual(40);
    expect(context.desks?.storage?.condition?.enablingTool).toBe(
      'manage_storage',
    );
    expect(context.desks?.storage?.condition?.lots.length).toBeLessThanOrEqual(
      40,
    );
    expect(context.desks?.herdWork?.feedHazard).toBeDefined();
    expect(Array.isArray(context.desks?.herdWork?.procedure)).toBe(true);
    expect(typeof context.desks?.herdWork?.weanedHeadPremiumCents).toBe(
      'number',
    );
  });

  test('activity and logistics project bounded day rows and counts', async () => {
    const run = await createRun({ seed: 'activity-logistics' });
    const context = contextFor(createSession(run));
    const activity = context.desks?.activity;
    expect(activity).toBeDefined();
    expect(activity?.postings.length).toBeLessThanOrEqual(40);
    expect(activity?.events.length).toBeLessThanOrEqual(40);
    expect(activity?.postingCount).toBeGreaterThanOrEqual(
      activity?.postings.length ?? 0,
    );
    expect(activity?.eventCount).toBeGreaterThanOrEqual(
      activity?.events.length ?? 0,
    );
    const logistics = context.desks?.logistics;
    expect(logistics?.fieldCount).toBeGreaterThan(0);
    expect(logistics?.workOrderCount).toBeGreaterThanOrEqual(0);
    expect(logistics?.workOrderIds.length).toBeLessThanOrEqual(40);
    expect(logistics?.queuedWorkOrders).toBeGreaterThanOrEqual(0);
    expect(logistics?.pendingDeliveries).toBeGreaterThanOrEqual(0);
    expect(logistics?.enablingTool).toBe('get_input_market');
  });

  test('climate regime and extreme pack reach the weather desk', async () => {
    const run = await createRun({ seed: 'climate-desk' });
    const session = createSession(run);
    const state = session.run.state;
    const patched = {
      ...state,
      climate: {
        ...(state.climate ?? {}),
        regime: {
          regimeId: 'drought-watch',
          kind: 'drought',
          severity: 2,
          endsYearIndex: 0,
          endsDay: 120,
        },
        enabledExtremePack: ['heat', 'dust'],
      },
    } as unknown as typeof state;
    const context = contextFor(session, patched);
    expect(context.desks?.weather?.climate).toMatchObject({
      regime: { regimeId: 'drought-watch', kind: 'drought', severity: 2 },
      enabledExtremePack: ['heat', 'dust'],
    });
  });

  test('tmr mixing and quarantined feed project lot condition', async () => {
    const run = await createRun({ seed: 'tmr-feed' });
    const session = createSession(run);
    const state = session.run.state;
    const baseLot = { unit: 'kg', valueCents: 0, quantity: 10 } as const;
    const patched = {
      ...state,
      inventory: [
        ...state.inventory,
        {
          ...baseLot,
          id: 'LOT-TMR-1',
          productId: 'tmr-ration',
          components: ['silage', 'hay'],
          grainSharePct: 55,
          tmrMix: {
            mixedByMachineId: 'MIX-1',
            componentKg: { silage: 60, hay: 40 },
            grainSharePct: 55,
            calibrationDebitPct: 4,
            mixingHours: 1,
            fuelBurnL: 2,
            wearPoints: 1,
            frozenSilage: true,
            pad: {
              waterFraction: 0.9,
              temperatureC: 1,
              trafficOverride: false,
            },
          },
        },
        { ...baseLot, id: 'LOT-FEED-Q', productId: 'hay', quarantined: true },
      ],
    } as unknown as typeof state;
    const context = contextFor(session, patched);
    const tmr = context.desks?.herdWork?.tmrMixing;
    expect(tmr?.lotCount).toBe(1);
    expect(tmr?.frozenFeedCount).toBe(1);
    expect(tmr?.untrafficablePadCount).toBe(1);
    expect(tmr?.enablingTool).toBe('mix_tmr');
    expect(tmr?.lots[0]).toMatchObject({
      lotId: 'LOT-TMR-1',
      components: ['silage', 'hay'],
      grainSharePct: 55,
      calibrationDebitPct: 4,
      frozenSilage: true,
      waterFraction: 0.9,
      temperatureC: 1,
    });
    const hazard = context.desks?.herdWork?.feedHazard;
    expect(hazard?.quarantinedLotIds).toContain('LOT-FEED-Q');
    expect(hazard?.alerts[0]?.severity).toBe('high');
    expect(hazard?.enablingTool).toBe('manage_livestock');
  });

  test('seed products publish the deposit and restocking shares', async () => {
    const run = await createRun({ seed: 'seed-deposit-share' });
    const session = createSession(run);
    const context = buildTurnContext({
      session,
      sessionView: sessionView('run-ref'),
      turnId: 'turn-1',
      round: 0,
      phase: 'morning',
    });
    const seed = context.products.find(
      (product) => product.category === 'seed',
    );
    expect(seed).toBeDefined();
    expect(seed?.seedDepositPct).toBe(0.1);
    expect(seed?.seedRestockingFeePct).toBe(0.1);
    const other = context.products.find(
      (product) => product.category !== 'seed',
    );
    expect(other).toBeDefined();
    expect(other?.seedDepositPct).toBeUndefined();
    expect(other?.seedRestockingFeePct).toBeUndefined();
  });

  test('saleable lots publish the storage-quality outlook', async () => {
    const run = await createRun({ seed: 'crop-quality-outlook' });
    const session = createSession(run);
    const state = session.run.state;
    const baseLot = state.inventory[0];
    if (baseLot === undefined) throw new Error('missing inventory lot');
    const patched = {
      ...state,
      inventory: [
        {
          ...baseLot,
          id: 'LOT-BARLEY-1',
          productId: 'barley',
          quantity: 100,
          unit: 'bu',
          grade: 'No. 1',
          moisturePct: 14,
          germinationPct: 96,
          storageQuality: {
            cropId: 'barley',
            storedYearIndex: state.clock.yearIndex,
            storedDay: state.clock.day,
          },
        },
      ],
    } as unknown as typeof state;
    const context = buildTurnContext({
      session: { ...session, run: { ...session.run, state: patched } },
      sessionView: sessionView('run-ref'),
      turnId: 'turn-1',
      round: 0,
      phase: 'morning',
    });
    const lot = context.desks?.sales?.saleableLots?.[0];
    expect(lot?.cropQualityOutlook?.projectedGerminationPct).toBe(96);
    expect(
      lot?.cropQualityOutlook?.germinationDecayPctPer30Days,
    ).toBeGreaterThan(0);
  });
});

describe('pest scouting date projection', () => {
  test('publishes the latest scouting date on the field pest row', async () => {
    const run = await createRun({ seed: 'pest-scout-date' });
    const session = createSession(run);
    const build = () =>
      buildTurnContext({
        session,
        sessionView: sessionView('run-ref'),
        turnId: 'turn-1',
        round: 0,
        phase: 'morning',
      });
    const rows = build().desks?.pest?.fieldPests ?? [];
    if (rows.length === 0) return;
    const targetId = rows[0]?.fieldId;
    const state = run.state as unknown as {
      fields: { id: string; scoutingHistory?: unknown[] }[];
    };
    const field = state.fields.find((entry) => entry.id === targetId);
    if (field === undefined) throw new Error('field not found');
    field.scoutingHistory = [
      {
        id: 'SC-1',
        yearIndex: 0,
        day: 2,
        pressure: 0.1,
        uncertainty: 0.2,
        source: 'walk',
      },
      {
        id: 'SC-2',
        yearIndex: 0,
        day: 5,
        pressure: 0.2,
        uncertainty: 0.2,
        source: 'walk',
      },
    ];
    const next = build().desks?.pest?.fieldPests?.find(
      (row) => row.fieldId === targetId,
    );
    expect(next?.lastScoutedDay).toBe(5);
    expect(next?.lastScoutedYearIndex).toBe(0);
  });
});
