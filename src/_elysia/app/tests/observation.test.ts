import { describe, expect, test } from 'bun:test';
import { createRun, createSession } from '../src/benchmark.ts';
import type { SessionView } from '../src/protocol.ts';
import {
  buildTurnContext,
  nightCloseView,
  redactSeeds,
  spatialView,
} from '../src/sessions/observation.ts';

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
    expect(
      context.desks?.ecology?.wildlife?.controls.length,
    ).toBeGreaterThan(0);
    expect(
      context.desks?.ecology?.wildlife?.species?.length,
    ).toBeGreaterThan(0);
    expect(context.desks?.ecology?.wildlife?.maxDamageShare).toBe(0.18);
    expect(context.desks?.equipment?.fuel?.yardCapacityL).toBe(2000);
    expect(context.desks?.speciesChores?.due).toBeGreaterThanOrEqual(0);
    expect(Array.isArray(context.desks?.speciesChores?.chores)).toBe(true);
    expect(context.desks?.equipment?.fuel?.yardDieselL).toBeGreaterThanOrEqual(
      0,
    );
    expect(context.guards).toBeUndefined();
    expect(
      context.desks?.equipment?.fuel?.quoteCentsPerL,
    ).toBeGreaterThan(0);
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
    expect(contracts?.negotiations?.[0]?.offers).toHaveLength(2);
    expect(JSON.stringify(contracts)).not.toContain('reservationPriceCents');
    expect(JSON.stringify(contracts)).not.toContain('1234');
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
    expect(
      typeof context.desks?.equipment?.forageCutWindow?.canCut,
    ).toBe('boolean');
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
    expect(context.desks?.valueAdded?.lines[0]).toMatchObject({
      id: 'LINE-1',
      kind: 'cheese',
      capacityKgPerDay: 120,
      remainingKg: 120,
      salePriceCentsPerKg: 8500,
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
      { tool: 'sell_spot', failures: 3, locked: true, clearingPhase: 'afternoon' },
      { tool: 'spray_field', failures: 2, locked: false, clearingPhase: 'afternoon' },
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
    expect(customHire?.offers[0]).toMatchObject({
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
