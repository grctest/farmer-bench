/** Diversified enterprises: agritourism, field-to-energy and biogas. */
import { describe, expect, test } from 'bun:test';
import { expectTypeOf } from 'expect-type';
import { loadCatalogBundle } from '../../../src/farmbench/catalog/loader.ts';
import {
  applyDigestate,
  buildDigester,
  convertFieldToEnergy,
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
    const settled = settleEnergyContracts(converted.state, rich.clock);
    expect(settled.ok).toBe(true);
    if (!settled.ok) throw new TypeError('settlement failed');
    expect(settleEnergyContracts(settled.state, rich.clock).ok).toBe(false);
    const navBefore = scoreFarmRun(rich, rich).terminal.total;
    const navAfter = scoreFarmRun(converted.state, converted.state).terminal
      .total;
    expect(navBefore).not.toBe(navAfter);
  });

  test('digester is scale-gated, settles revenue and returns digestate N', () => {
    const base = buildStartingState(catalog);
    expect(buildDigester(base, base.clock).ok).toBe(false);
    const rich = {
      ...base,
      finance: { ...base.finance, cashCents: 100_000_000 },
      livestock: base.livestock.map((herd) => ({ ...herd, head: 150 })),
    };
    const built = buildDigester(rich, rich.clock);
    expect(built.ok).toBe(true);
    if (!built.ok) throw new TypeError('digester failed');
    expect(
      built.state.structures.some((s) => s.id.startsWith('DIGESTER')),
    ).toBe(true);
    const settled = settleBiogasRevenue(built.state, rich.clock);
    expect(settled.ok).toBe(true);
    if (!settled.ok) throw new TypeError('biogas failed');
    expect(settleBiogasRevenue(settled.state, rich.clock).ok).toBe(false);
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
    expect(['OK', 'INSUFFICIENT_FUNDS']).toContain(converted.code);
  });
});

// Compile-time type contracts (checked by `tsc --noEmit`; erased at runtime).
expectTypeOf(hostAgritourism).not.toBeAny();
expectTypeOf(convertFieldToEnergy).not.toBeAny();
