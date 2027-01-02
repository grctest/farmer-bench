/** P0 source-integrity guards: energy, net metering, biogas, credits and co-op. */
import { describe, expect, test } from 'bun:test';
import { loadCatalogBundle } from '../../../src/farmbench/catalog/loader.ts';
import {
  applyDigestate,
  buildDigester,
  convertFieldToEnergy,
  DIGESTER_CAPITAL_CENTS,
  DIGESTER_FEEDSTOCK_KG_PER_HEAD_PER_SEASON,
  DIVERSIFIED_DECOMMISSION_SHARE,
  DIVERSIFIED_RESALE_SHARE,
  digesterNavDeltaCents,
  diversifiedDisposalProceedsCents,
  ENERGY_SETTLEMENT_DAYS,
  energyConversionQuote,
  settleBiogasRevenue,
  settleEnergyContracts,
} from '../../../src/farmbench/engine/diversified-enterprises.ts';
import {
  ECOSYSTEM_SHORT_TERM_CONTRACT_YEARS,
  ecosystemCreditsNavCents,
  ecosystemEnrollmentRecordForSeason,
  ecosystemRecordExpired,
  ecosystemShortTermProgram,
  expireEcosystemRecordsForState,
  verifyEcosystemCredits,
} from '../../../src/farmbench/engine/ecosystem-markets.ts';
import { createRun } from '../../../src/farmbench/engine/facade.ts';
import {
  patronageNight,
  taxableIncomeIncludingPatronageCents,
} from '../../../src/farmbench/engine/finance/transfers-night.ts';
import {
  applyCustomWorkStandingHit,
  customWorkBuyerStanding,
  postCustomWorkLateLiability,
  publishedCustomWorkOffers,
  recordCustomWorkSale,
  resolvePublishedCustomWorkRates,
} from '../../../src/farmbench/engine/finance.ts';
import {
  accountBalanceCents,
  assertLedgerBalanced,
  postLedgerEntry,
} from '../../../src/farmbench/engine/ledger.ts';
import {
  creditPowerExportMeter,
  powerExportQuoteCents,
  settlePowerExport,
} from '../../../src/farmbench/engine/power-system.ts';
import { buildStartingState } from '../../../src/farmbench/engine/scenario.ts';
import type { FarmState } from '../../../src/farmbench/engine/state/types.ts';
import {
  createSession,
  invokeTool,
} from '../../../src/farmbench/runner/dispatcher.ts';

// @lat: [[unit-engine#Engine unit tests#p0-energy-ecosystem-integrity]]
const catalog = await loadCatalogBundle();

function openField(state: FarmState): string {
  return (
    state.fields.find((field) => field.cropStand === undefined)?.id ??
    state.fields[0]?.id ??
    'F-001'
  );
}

interface LooseResult {
  readonly ok?: boolean;
  readonly code?: string;
  readonly data?: Record<string, unknown>;
}

function asResult(value: unknown): LooseResult {
  return value as LooseResult;
}

describe('P0 energy integrity', () => {
  test('a conversion is whole-field and quotes the per-acre diagnostics', () => {
    const base = buildStartingState(catalog);
    const fieldId = openField(base);
    const fieldAcres =
      base.fields.find((field) => field.id === fieldId)?.acres ?? 0;
    const quote = energyConversionQuote(base, fieldId, 'solar', 1);
    expect(quote.acres).toBe(fieldAcres);
    expect(quote.requestedAcres).toBe(1);
    expect(quote.capitalCents).toBe(fieldAcres * 900_000);
    expect(quote.affordable).toBe(false);
    expect(quote.minStageAcres).toBe(1);
    expect(quote.minCapitalCents).toBe(900_000);
    expect(quote.affordableAcres).toBeGreaterThanOrEqual(1);

    const full = convertFieldToEnergy(base, fieldId, 'solar', base.clock);
    expect(full.ok).toBe(false);
    expect(asResult(full).code).toBe('INSUFFICIENT_FUNDS');
    expect(asResult(full).data?.['requiredCents']).toBeGreaterThan(
      base.finance.cashCents,
    );
    expect(asResult(full).data?.['minStageAcres']).toBe(1);

    const ledger = postLedgerEntry(base.ledger, base.clock, 'test funding', [
      { accountId: 'cash', direction: 'debit', amountCents: 100_000_000 },
      {
        accountId: 'owner_equity',
        direction: 'credit',
        amountCents: 100_000_000,
      },
    ]);
    const funded: FarmState = {
      ...base,
      ledger,
      finance: {
        ...base.finance,
        cashCents: accountBalanceCents(ledger, 'cash'),
      },
    };
    const converted = convertFieldToEnergy(
      funded,
      fieldId,
      'solar',
      funded.clock,
      1,
    );
    expect(converted.ok).toBe(true);
    if (!converted.ok) return;
    expect(converted.data?.['acres']).toBe(fieldAcres);
    expect(converted.data?.['staged']).toBe(false);
    expect(converted.state.finance.cashCents).toBe(
      funded.finance.cashCents - fieldAcres * 900_000,
    );
    assertLedgerBalanced(converted.state.ledger);
  });

  test('wind generation follows the weather-derived multiplier into cash', () => {
    const base = buildStartingState(catalog);
    const rich = {
      ...base,
      finance: { ...base.finance, cashCents: 100_000_000 },
    };
    const converted = convertFieldToEnergy(
      rich,
      openField(rich),
      'wind',
      rich.clock,
    );
    expect(converted.ok).toBe(true);
    if (!converted.ok) return;
    const low = settleEnergyContracts(
      converted.state,
      { ...rich.clock, day: 365 },
      {
        windMultiplier: 0.4,
      },
    );
    const high = settleEnergyContracts(
      converted.state,
      { ...rich.clock, day: 365 },
      {
        windMultiplier: 1.6,
      },
    );
    expect(low.ok).toBe(true);
    expect(high.ok).toBe(true);
    if (!low.ok || !high.ok) return;
    expect(high.data?.['windMultiplier']).toBe(1.6);
    expect(high.revenueCents).toBeGreaterThan(low.revenueCents);
    expect(
      high.state.extendedSystems?.diversified?.energySites[0]
        ?.lastSettledWindMultiplier,
    ).toBe(1.6);
    assertLedgerBalanced(high.state.ledger);
  });

  test('energy settlement credits a state meter that pays a real export credit', () => {
    const base = buildStartingState(catalog);
    const rich = {
      ...base,
      finance: { ...base.finance, cashCents: 100_000_000 },
    };
    const converted = convertFieldToEnergy(
      rich,
      openField(rich),
      'solar',
      rich.clock,
    );
    expect(converted.ok).toBe(true);
    if (!converted.ok) return;
    const settled = settleEnergyContracts(
      converted.state,
      { ...rich.clock, day: 365 },
      {
        solarMjSeasonTotal: 1000,
      },
    );
    expect(settled.ok).toBe(true);
    if (!settled.ok) return;
    const metered = settled.state.extendedSystems?.power?.exportMeterKwh ?? 0;
    expect(metered).toBeGreaterThan(0);
    const settlementData = settled.data as {
      readonly kwhGenerated: number;
      readonly contractedKwh: number;
      readonly exportKwh: number;
    };
    expect(settlementData.contractedKwh + settlementData.exportKwh).toBe(
      settlementData.kwhGenerated,
    );
    const quote = powerExportQuoteCents(settled.state);
    expect(quote.creditCents).toBeGreaterThan(0);
    const exported = settlePowerExport(settled.state, rich.clock);
    expect(exported.ok).toBe(true);
    if (!exported.ok) return;
    expect(exported.state.finance.cashCents).toBe(
      settled.state.finance.cashCents + quote.creditCents,
    );
    expect(exported.state.extendedSystems?.power?.exportMeterKwh).toBe(0);
    expect(exported.state.extendedSystems?.power?.exportedKwh).toBe(metered);
    assertLedgerBalanced(exported.state.ledger);
    // The export credit is settled once per year credit sequence: a replay
    // reports ALREADY_SETTLED instead of masquerading as an empty meter.
    expect(asResult(settlePowerExport(exported.state, rich.clock)).code).toBe(
      'ALREADY_SETTLED',
    );

    const manuallyMetered = creditPowerExportMeter(rich, 100);
    expect(manuallyMetered.extendedSystems?.power?.exportMeterKwh).toBe(100);
  });

  test('the power-export tool is reachable and ignores a spoofed price', async () => {
    const run = await createRun({ seed: 'p0-power-tool' });
    // The export surface is gated on a metered power system: convert a field
    // first so the tool is offered rather than phase-unavailable.
    const rich = {
      ...run.state,
      finance: { ...run.state.finance, cashCents: 100_000_000 },
    };
    const converted = convertFieldToEnergy(
      rich,
      openField(rich),
      'solar',
      rich.clock,
    );
    expect(converted.ok).toBe(true);
    if (!converted.ok) return;
    const session = createSession({ ...run, state: converted.state });
    const result = await invokeTool(session, 'settle_power_export', {
      priceCents: 1,
      tariffCentsPerKwh: 1,
      exportKwh: 1_000_000,
    });
    expect(['OK', 'NOTHING_TO_SETTLE']).toContain(result.code);
    expect(Array.isArray(asResult(result).data?.['ignoredArgs'])).toBe(true);
  });

  test('retiring an energy site pays the decommission liability from cash', async () => {
    const run = await createRun({ seed: 'p0-decommission' });
    const ledger = postLedgerEntry(
      run.state.ledger,
      run.state.clock,
      'test funding',
      [
        { accountId: 'cash', direction: 'debit', amountCents: 100_000_000 },
        {
          accountId: 'owner_equity',
          direction: 'credit',
          amountCents: 100_000_000,
        },
      ],
    );
    const session = createSession({
      ...run,
      state: {
        ...run.state,
        ledger,
        finance: {
          ...run.state.finance,
          cashCents: accountBalanceCents(ledger, 'cash'),
        },
      },
    });
    const fieldId = openField(session.run.state);
    const converted = await invokeTool(session, 'convert_field_to_energy', {
      fieldId,
      technology: 'solar',
      acres: 1,
    });
    expect(converted.code).toBe('OK');
    const cashBefore = session.run.state.finance.cashCents;
    const retired = await invokeTool(session, 'retire_enterprise', {
      target: 'energy',
    });
    expect(retired.code).toBe('OK');
    const retiredData = asResult(retired).data;
    expect(retiredData?.['decommissionCashPaidCents']).toBeGreaterThan(0);
    expect(session.run.state.finance.cashCents).toBe(
      cashBefore +
        Number(retiredData?.['realizedProceedsCents'] ?? 0) -
        Number(retiredData?.['decommissionCashPaidCents'] ?? 0),
    );
    assertLedgerBalanced(session.run.state.ledger);
  });
});

describe('P0 biogas integrity', () => {
  test('one season is NAV non-destructive, digestate is idempotent and resale pays cash', () => {
    const base = buildStartingState(catalog);
    const rich = {
      ...base,
      finance: { ...base.finance, cashCents: 100_000_000 },
      livestock: base.livestock.map((herd) => ({
        ...herd,
        head: 150,
        manureKg: 150 * DIGESTER_FEEDSTOCK_KG_PER_HEAD_PER_SEASON,
      })),
    };
    const built = buildDigester(rich, rich.clock);
    expect(built.ok).toBe(true);
    if (!built.ok) return;
    expect(digesterNavDeltaCents()).toBe(
      Math.round(DIGESTER_CAPITAL_CENTS * DIVERSIFIED_RESALE_SHARE) -
        DIGESTER_CAPITAL_CENTS -
        Math.round(DIGESTER_CAPITAL_CENTS * DIVERSIFIED_DECOMMISSION_SHARE),
    );
    expect(built.data?.['navDeltaCents']).toBe(digesterNavDeltaCents());

    const fieldId = openField(built.state);
    const dueClock = {
      ...built.state.clock,
      day: ENERGY_SETTLEMENT_DAYS,
    };
    const settled = settleBiogasRevenue(built.state, dueClock);
    expect(settled.ok).toBe(true);
    if (!settled.ok) return;
    const first = applyDigestate(settled.state, fieldId, built.state.clock);
    expect(first.ok).toBe(true);
    if (!first.ok) return;
    const second = applyDigestate(first.state, fieldId, built.state.clock);
    expect(second.ok).toBe(false);
    expect(asResult(second).code).toBe('ALREADY_APPLIED');

    const digesterId =
      built.state.extendedSystems?.diversified?.digesters[0]?.id;
    expect(digesterId).toBeDefined();
    expect(
      diversifiedDisposalProceedsCents(built.state, digesterId ?? ''),
    ).toBeGreaterThan(0);
    expect(diversifiedDisposalProceedsCents(built.state, 'missing')).toBe(0);
  });
});

describe('P0 ecosystem-credit integrity', () => {
  const program = catalog.ecosystemMarkets?.programs[0];
  if (program === undefined) throw new TypeError('missing ecosystem program');

  test('the one-season option expires and auto-settles within 365 days', () => {
    expect(ECOSYSTEM_SHORT_TERM_CONTRACT_YEARS).toBe(1);
    expect(program.contract_years).toBeGreaterThanOrEqual(3);
    const seasonProgram = ecosystemShortTermProgram(program);
    expect(seasonProgram.contract_years).toBe(1);
    const enrolled = ecosystemEnrollmentRecordForSeason({
      id: 'ECO-P0',
      program: seasonProgram,
      fieldId: openField(buildStartingState(catalog)),
      cropId: 'corn',
      practice: 'cover_crop',
      acres: 10,
      yearIndex: 0,
      day: 1,
    });
    expect(enrolled.endsYearIndex).toBe(0);
    expect(enrolled.endsDay).toBe(365);
    expect(ecosystemRecordExpired(enrolled, 0, 365)).toBe(true);
    expect(ecosystemRecordExpired(enrolled, 1, 1)).toBe(true);
    const verified = verifyEcosystemCredits({
      record: enrolled,
      program: seasonProgram,
      yearIndex: 0,
      day: 200,
      practiceVerified: true,
    });
    expect(verified.status).toBe('verified');
    const quote = verified.settlementQuoteCents ?? 0;
    expect(quote).toBeGreaterThan(0);

    const base = buildStartingState(catalog);
    const state: FarmState = {
      ...base,
      clock: { ...base.clock, yearIndex: 1, day: 1 },
      ecosystemMarkets: { records: [verified] },
    };
    const before = state.finance.cashCents;
    const after = expireEcosystemRecordsForState(state, state.clock);
    expect(after.finance.cashCents).toBe(before + quote);
    expect(after.ecosystemMarkets?.records?.[0]?.status).toBe('expired');
    expect(after.ecosystemMarkets?.records?.[0]?.note).toBe('credits settled');
    assertLedgerBalanced(after.ledger);
    expect(ecosystemCreditsNavCents(after, [seasonProgram])).toBe(0);
    const twice = expireEcosystemRecordsForState(after, state.clock);
    expect(twice.finance.cashCents).toBe(after.finance.cashCents);
  });

  test('the season enrollment tool is reachable', async () => {
    const run = await createRun({ seed: 'p0-eco-tool' });
    const session = createSession(run);
    const result = await invokeTool(session, 'enroll_ecosystem_market_season', {
      programId: 'eco-carbon-cover',
      fieldId: openField(session.run.state),
      cropId: 'corn',
      practice: 'cover_crop',
      acres: 5,
    });
    expect(['OK', 'FIELD_PRACTICE_INELIGIBLE']).toContain(result.code);
    if (result.code === 'OK') {
      expect(asResult(result).data?.['contractYears']).toBe(1);
    }
  });

  test('a permanence clawback lowers ecosystem registry standing', async () => {
    const run = await createRun({ seed: 'p0-clawback' });
    const seasonProgram = ecosystemShortTermProgram(program);
    const verified = verifyEcosystemCredits({
      record: ecosystemEnrollmentRecordForSeason({
        id: 'ECO-CLAW',
        program: seasonProgram,
        fieldId: openField(run.state),
        cropId: 'corn',
        practice: 'cover_crop',
        acres: 10,
        yearIndex: 0,
        day: 1,
      }),
      program: seasonProgram,
      yearIndex: 0,
      day: 200,
      practiceVerified: true,
    });
    (run as unknown as { state: FarmState }).state = {
      ...run.state,
      ecosystemMarkets: {
        records: [{ ...verified, settledYearIndex: 0, settledDay: 200 }],
      },
    };
    const session = createSession(run);
    const result = await invokeTool(session, 'cancel_ecosystem_enrollment', {
      recordId: verified.id,
    });
    expect(result.code).toBe('OK');
    expect(asResult(result).data?.['clawbackCents']).toBeGreaterThan(0);
    expect(
      asResult(result).data?.['ecosystemRegistryStandingAfter'],
    ).toBeLessThan(
      asResult(result).data?.['ecosystemRegistryStandingBefore'] as number,
    );
    // The clawback must not dent processor buyer standing: that score prices
    // grain sales and is unrelated to an ecosystem-registry consequence.
    expect(
      session.run.state.reputation?.counterparties['processor']?.score,
    ).toBe(50);
    assertLedgerBalanced(session.run.state.ledger);
  });
});

describe('P0 co-op patronage integrity', () => {
  test('uses the published split, posts equity to the ledger and is taxable once', () => {
    const base = buildStartingState(catalog);
    const clock = { ...base.clock, yearIndex: 0, day: 365 };
    const ledger = postLedgerEntry(
      postLedgerEntry(base.ledger, clock, 'Co-op membership share', [
        {
          accountId: 'coop_equity',
          direction: 'debit',
          amountCents: 100_000,
        },
        { accountId: 'cash', direction: 'credit', amountCents: 100_000 },
      ]),
      clock,
      'Grain delivered',
      [
        {
          accountId: 'cash',
          direction: 'debit',
          amountCents: 10_000_000,
        },
        {
          accountId: 'crop_sales',
          direction: 'credit',
          amountCents: 10_000_000,
        },
      ],
    );
    const state: FarmState = {
      ...base,
      clock,
      ledger,
      finance: {
        ...base.finance,
        cashCents: accountBalanceCents(ledger, 'cash'),
      },
      extendedSystems: {
        ...base.extendedSystems,
        coop: {
          equityCents: 100_000,
          membershipShares: 1,
          deliveredBushels: 10_000,
        },
      },
    };
    const ctx = { clock, seed: 'p0-coop', inspectionProbability: 0.1 };
    const beforeIncome = taxableIncomeIncludingPatronageCents(state);
    const after = patronageNight(state, ctx);
    expect(after.extendedSystems?.coop?.cashPatronageCents).toBe(25_000);
    expect(after.extendedSystems?.coop?.equityCents).toBe(125_000);
    expect(accountBalanceCents(after.ledger, 'coop_equity')).toBe(125_000);
    expect(accountBalanceCents(after.ledger, 'coop_patronage')).toBe(50_000);
    expect(after.finance.cashCents).toBe(state.finance.cashCents + 25_000);
    expect(taxableIncomeIncludingPatronageCents(after)).toBe(
      beforeIncome + 50_000,
    );
    assertLedgerBalanced(after.ledger);
    const again = patronageNight(after, ctx);
    expect(again.finance.cashCents).toBe(after.finance.cashCents);
  });
});

describe('P0 custom-hire offer authority', () => {
  test('caller rate/units are rejected without an offer and ignored with one', () => {
    const base = buildStartingState(catalog);
    const rejected = resolvePublishedCustomWorkRates(base, {
      offerId: 'OFFER-A',
      rateCents: 999_999,
      units: 999,
    });
    expect(rejected.ok).toBe(false);
    expect(asResult(rejected).code).toBe('NO_OFFER');

    const posted: FarmState = {
      ...base,
      programsState: {
        applications: ['custom_offer:OFFER-A:500:2:0'],
        funds: {},
      },
    };
    const resolved = resolvePublishedCustomWorkRates(posted, {
      offerId: 'OFFER-A',
      rateCents: 999_999,
      units: 999,
    });
    expect(resolved.ok).toBe(true);
    if (!resolved.ok) return;
    expect(resolved.offer.rateCents).toBe(500);
    expect(resolved.offer.units).toBe(2);
    expect(resolved.ignoredCallerArgs).toContain('rateCents');
    expect(publishedCustomWorkOffers(posted)).toHaveLength(1);
  });

  test('late liability debits cash and standing reaches a sale-priced counterparty', () => {
    const base = buildStartingState(catalog);
    const liable = postCustomWorkLateLiability(base, base.clock, 5_000);
    expect(liable.finance.cashCents).toBe(base.finance.cashCents - 5_000);
    expect(accountBalanceCents(liable.ledger, 'losses')).toBe(5_000);
    assertLedgerBalanced(liable.ledger);

    const standing = applyCustomWorkStandingHit(
      base,
      base.clock,
      'neighbour:neighbour-hansen',
      5,
    );
    expect(customWorkBuyerStanding(standing)).toBe(45);
    expect(customWorkBuyerStanding(recordCustomWorkSale(base, 60_000))).toBe(
      52,
    );
  });
});
