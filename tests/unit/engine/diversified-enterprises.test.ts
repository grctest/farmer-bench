/** Diversified enterprises: agritourism, field-to-energy and biogas. */
import { describe, expect, test } from 'bun:test';
import { expectTypeOf } from 'expect-type';
import { loadCatalogBundle } from '../../../src/farmbench/catalog/loader.ts';
import {
  applyDigestate,
  buildDigester,
  convertFieldToEnergy,
  ENERGY_SETTLEMENT_DAYS,
  energyPaybackYears,
  hostAgritourism,
  settleBiogasRevenue,
  settleEnergyContracts,
} from '../../../src/farmbench/engine/diversified-enterprises.ts';
import { createRun } from '../../../src/farmbench/engine/facade.ts';
import { buildStartingState } from '../../../src/farmbench/engine/scenario.ts';
import { scoreFarmRun } from '../../../src/farmbench/engine/scoring.ts';
import {
  createSession,
  invokeTool,
} from '../../../src/farmbench/runner/dispatcher.ts';

const catalog = await loadCatalogBundle();

// @lat: [[unit-engine#Engine unit tests#diversified enterprises]]
describe('diversified enterprises', () => {
  test('agritourism pays revenue, charges labour and respects season/capacity', () => {
    const base = buildStartingState(catalog);
    const summer = { ...base, clock: { ...base.clock, day: 200 } };
    const before = summer.finance.cashCents;
    const hosted = hostAgritourism(summer, 'farm_tours', 10, summer.clock);
    expect(hosted.ok).toBe(true);
    if (!hosted.ok) throw new TypeError('host failed');
    expect(hosted.revenueCents).toBeGreaterThan(0);
    expect(hosted.state.finance.cashCents).toBeGreaterThan(before);
    const event = hosted.state.extendedSystems?.diversified?.events[0];
    expect(event?.labourCostCents).toBeGreaterThan(0);
    expect(hostAgritourism(summer, 'farm_tours', 1000, summer.clock).ok).toBe(
      false,
    );
    const winter = { ...summer, clock: { ...summer.clock, day: 20 } };
    expect(hostAgritourism(winter, 'farm_tours', 10, winter.clock).ok).toBe(
      false,
    );
  });

  test('field conversion marks the field, posts capital and settles once', () => {
    const base = buildStartingState(catalog);
    const rich = {
      ...base,
      finance: { ...base.finance, cashCents: 100_000_000 },
    };
    const fieldId = rich.fields[0]?.id ?? 'F-001';
    const converted = convertFieldToEnergy(rich, fieldId, 'solar', rich.clock);
    expect(converted.ok).toBe(true);
    if (!converted.ok) throw new TypeError('conversion failed');
    expect(converted.state.fields[0]?.energyUse?.technology).toBe('solar');
    expect(
      converted.state.extendedSystems?.diversified?.energySites[0]
        ?.annualRevenueCents,
    ).toBeGreaterThan(0);
    expect(
      convertFieldToEnergy(converted.state, fieldId, 'wind', rich.clock).ok,
    ).toBe(false);
    const dueClock = { ...rich.clock, day: 365 };
    const settled = settleEnergyContracts(converted.state, dueClock);
    expect(settled.ok).toBe(true);
    if (!settled.ok) throw new TypeError('settlement failed');
    expect(settleEnergyContracts(settled.state, dueClock).ok).toBe(false);
    const navBefore = scoreFarmRun(rich, rich).terminal.total;
    const navAfter = scoreFarmRun(converted.state, converted.state).terminal
      .total;
    expect(navBefore).not.toBe(navAfter);
  });

  test('annual energy settlement waits for the settlement day', () => {
    const base = buildStartingState(catalog);
    const rich = {
      ...base,
      finance: { ...base.finance, cashCents: 100_000_000 },
    };
    const converted = convertFieldToEnergy(
      rich,
      rich.fields[0]?.id ?? 'F-001',
      'solar',
      rich.clock,
      1,
    );
    if (!converted.ok) throw new TypeError('conversion failed');
    const early = settleEnergyContracts(converted.state, rich.clock, {
      solarMjSeasonTotal: 1_000,
    });
    expect(early.ok).toBe(false);
    if (early.ok) return;
    expect(early.code).toBe('NOT_DUE');
    expect(early.data?.['settlementDueDay']).toBe(ENERGY_SETTLEMENT_DAYS);
    expect(
      converted.state.ledger.postings.some((posting) =>
        posting.onceKey?.startsWith('energy-settlement:'),
      ),
    ).toBe(false);

    const due = settleEnergyContracts(
      converted.state,
      { ...rich.clock, day: ENERGY_SETTLEMENT_DAYS },
      { solarMjSeasonTotal: 1_000 },
    );
    expect(due.ok).toBe(true);
    if (!due.ok) return;
    expect(
      due.state.ledger.postings.filter((posting) =>
        posting.onceKey?.startsWith('energy-settlement:'),
      ),
    ).toHaveLength(1);
  });

  test('energy payback follows metered generation and condition', () => {
    expect(energyPaybackYears('solar')).toBe(7.5);
    const base = buildStartingState(catalog);
    const rich = {
      ...base,
      finance: { ...base.finance, cashCents: 100_000_000 },
    };
    const converted = convertFieldToEnergy(
      rich,
      rich.fields[0]?.id ?? 'F-001',
      'solar',
      rich.clock,
      1,
    );
    if (!converted.ok) throw new TypeError('conversion failed');
    const settled = settleEnergyContracts(
      converted.state,
      { ...rich.clock, day: ENERGY_SETTLEMENT_DAYS },
      { solarMjSeasonTotal: 1_000 },
    );
    if (!settled.ok) throw new TypeError('settlement failed');
    const site = settled.state.extendedSystems?.diversified?.energySites[0];
    expect(site).toBeDefined();
    const healthy = energyPaybackYears('solar', site!, 100);
    const worn = energyPaybackYears('solar', site!, 25);
    expect(healthy).not.toBe(7.5);
    expect(worn).toBeGreaterThan(healthy);

    const weak = settleEnergyContracts(
      converted.state,
      { ...rich.clock, day: ENERGY_SETTLEMENT_DAYS },
      { solarMjSeasonTotal: 200 },
    );
    if (!weak.ok) throw new TypeError('settlement failed');
    const weakSite = weak.state.extendedSystems?.diversified?.energySites[0];
    expect(weakSite).toBeDefined();
    expect(energyPaybackYears('solar', weakSite!, 100)).toBeGreaterThan(
      healthy,
    );
  });

  test('digester is scale-gated, settles revenue and returns digestate N', () => {
    const base = buildStartingState(catalog);
    expect(buildDigester(base, base.clock).ok).toBe(false);
    const rich = {
      ...base,
      finance: { ...base.finance, cashCents: 100_000_000 },
      livestock: base.livestock.map((herd) => ({
        ...herd,
        head: 150,
        manureKg: 150 * 50,
      })),
    };
    const built = buildDigester(rich, rich.clock);
    expect(built.ok).toBe(true);
    if (!built.ok) throw new TypeError('digester failed');
    expect(
      built.state.structures.some((s) => s.id.startsWith('DIGESTER')),
    ).toBe(true);
    const settled = settleBiogasRevenue(built.state, {
      ...rich.clock,
      day: ENERGY_SETTLEMENT_DAYS,
    });
    expect(settled.ok).toBe(true);
    if (!settled.ok) throw new TypeError('biogas failed');
    expect(
      settleBiogasRevenue(settled.state, {
        ...rich.clock,
        day: ENERGY_SETTLEMENT_DAYS,
      }).ok,
    ).toBe(false);
    const fieldId = built.state.fields[0]?.id ?? 'F-001';
    const nitrogenBefore = settled.state.fields[0]?.soil.nitrogenKgHa ?? 0;
    const applied = applyDigestate(settled.state, fieldId, rich.clock);
    expect(applied.ok).toBe(true);
    if (!applied.ok) throw new TypeError('digestate failed');
    expect(applied.state.fields[0]?.soil.nitrogenKgHa ?? 0).toBeGreaterThan(
      nitrogenBefore,
    );
  });

  test('diversification tools are reachable and gates are public', async () => {
    const run = await createRun({ seed: 'diversified-tools' });
    const session = createSession(run);
    const status = await invokeTool(session, 'get_enterprise_status', {});
    expect(status.code).toBe('OK');
    const winter = await invokeTool(session, 'offer_agritourism', {
      offeringId: 'farm_tours',
      heads: 5,
    });
    expect(['OK', 'OUT_OF_SEASON']).toContain(winter.code);
    const converted = await invokeTool(session, 'convert_field_to_energy', {
      fieldId: session.run.state.fields[0]?.id ?? 'F-001',
      technology: 'solar',
    });
    expect(['OK', 'INSUFFICIENT_FUNDS', 'INSUFFICIENT_CASH']).toContain(
      converted.code,
    );
  });
});

// Compile-time type contracts (checked by `tsc --noEmit`; erased at runtime).
expectTypeOf(hostAgritourism).not.toBeAny();
expectTypeOf(convertFieldToEnergy).not.toBeAny();
