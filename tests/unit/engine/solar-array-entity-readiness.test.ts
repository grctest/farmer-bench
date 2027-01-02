/** Solar array entity-readiness regressions (SO-02, SO-04, SO-05, SO-06, SO-07). */
import { describe, expect, test } from 'bun:test';
import { loadCatalogBundle } from '../../../src/farmbench/catalog/loader.ts';
import { PHASES_PER_DAY } from '../../../src/farmbench/core/calendar.ts';
import { clockAtTick } from '../../../src/farmbench/engine/clock.ts';
import {
  convertFieldToEnergy,
  ENERGY_SETTLEMENT_DAYS,
  retireDiversifiedEnterprise,
  settleEnergyContracts,
} from '../../../src/farmbench/engine/diversified-enterprises.ts';
import {
  accountBalanceCents,
  postLedgerEntry,
} from '../../../src/farmbench/engine/ledger.ts';
import { applyStructureConditionWrite } from '../../../src/farmbench/engine/machinery.ts';
import { buildObservation } from '../../../src/farmbench/engine/observe.ts';
import { createCropStand } from '../../../src/farmbench/engine/phenology.ts';
import { buildStartingState } from '../../../src/farmbench/engine/scenario.ts';
import {
  computeNav,
  environmentalQualityBreakdown,
} from '../../../src/farmbench/engine/scoring.ts';
import { assertDiversifiedState } from '../../../src/farmbench/engine/state/invariants-extra.ts';
import type { FarmState } from '../../../src/farmbench/engine/state/types.ts';

const catalog = await loadCatalogBundle();

function openState(extraCash = 0): FarmState {
  const base = buildStartingState(catalog);
  const ledger =
    extraCash > 0
      ? postLedgerEntry(base.ledger, base.clock, 'test funding', [
          { accountId: 'cash', direction: 'debit', amountCents: extraCash },
          {
            accountId: 'owner_equity',
            direction: 'credit',
            amountCents: extraCash,
          },
        ])
      : base.ledger;
  return {
    ...base,
    ledger,
    finance: {
      ...base.finance,
      cashCents: accountBalanceCents(ledger, 'cash'),
    },
    fields: base.fields.map(({ cropStand: _cropStand, ...field }) => field),
    runConfig: { ...base.runConfig, weatherSeed: 'solar-array-readiness' },
  };
}

function convert(
  state: FarmState,
  fieldId: string,
): { state: FarmState; siteId: string; capitalCents: number } {
  const converted = convertFieldToEnergy(state, fieldId, 'solar', state.clock);
  if (!converted.ok) throw new Error(`conversion failed: ${converted.code}`);
  const siteId =
    converted.state.extendedSystems?.diversified?.energySites[0]?.id ?? '';
  return {
    state: converted.state,
    siteId,
    capitalCents: Number(converted.data?.['capitalCents']),
  };
}

describe('solar array entity readiness regressions', () => {
  test('SO-02 NAV structure write-down routes through energyCapacityFactor', () => {
    const state = openState(200_000_000);
    const fieldId = state.fields[0]?.id ?? 'F-001';
    const first = convert(state, fieldId);
    const fullResale = Math.round(first.capitalCents * 0.6);
    const baseline = environmentalQualityBreakdown(
      first.state,
    ).structureConditionCents;
    expect(computeNav(first.state).structures).toBeGreaterThanOrEqual(
      fullResale,
    );

    const damaged: FarmState = {
      ...first.state,
      structures: first.state.structures.map((structure) =>
        structure.id === first.siteId
          ? applyStructureConditionWrite(structure, 50)
          : structure,
      ),
    };
    const breakdown = environmentalQualityBreakdown(damaged);
    expect(breakdown.structureConditionCents).toBe(
      baseline - Math.round(fullResale * 0.5),
    );
    const navBefore = computeNav(first.state);
    const navAfter = computeNav(damaged);
    const netBefore =
      navBefore.structures +
      Math.min(
        0,
        environmentalQualityBreakdown(first.state).structureConditionCents,
      );
    const netAfter =
      navAfter.structures + Math.min(0, breakdown.structureConditionCents);
    expect(netBefore - netAfter).toBe(Math.round(fullResale * 0.5));
  });

  test('SO-04 retire then same-day reconvert issues a fresh site id', () => {
    const state = openState(200_000_000);
    const fieldId = state.fields[0]?.id ?? 'F-001';
    const first = convert(state, fieldId);
    const retired = retireDiversifiedEnterprise(
      first.state,
      first.state.clock,
      'energy',
    );
    expect(retired.ok).toBe(true);
    if (!retired.ok) return;
    const second = convert(retired.state, fieldId);
    expect(second.siteId).not.toBe(first.siteId);
    const ledger = second.state.ledger;
    expect(accountBalanceCents(ledger, 'accounts_payable')).toBe(
      Math.round(second.capitalCents * 0.1),
    );
    const replay = convertFieldToEnergy(
      second.state,
      fieldId,
      'solar',
      second.state.clock,
    );
    expect(replay.ok).toBe(false);
    if (replay.ok) return;
    expect(replay.code).toBe('ALREADY_CONVERTED');
  });

  test('SO-05 diversified invariants require the field and structure link', () => {
    const state = openState(200_000_000);
    const fieldId = state.fields[0]?.id ?? 'F-001';
    const converted = convert(state, fieldId);
    expect(() => assertDiversifiedState(converted.state)).not.toThrow();

    const brokenField: FarmState = {
      ...converted.state,
      fields: converted.state.fields.map((field) =>
        field.id === fieldId ? { ...field, energyUse: undefined } : field,
      ),
    };
    expect(() => assertDiversifiedState(brokenField)).toThrow(/energy meter/);

    const brokenDay: FarmState = {
      ...converted.state,
      extendedSystems: {
        ...converted.state.extendedSystems,
        diversified: {
          ...converted.state.extendedSystems!.diversified!,
          energySites: [
            {
              ...converted.state.extendedSystems!.diversified!.energySites[0]!,
              installedDay: 0,
            },
          ],
        },
      },
    };
    expect(() => assertDiversifiedState(brokenDay)).toThrow(/energy meter/);
  });

  test('SO-06 observation publishes site status and a settlement-due alert', () => {
    const state = openState(200_000_000);
    const fieldId = state.fields[0]?.id ?? 'F-001';
    const converted = convert(state, fieldId);
    const dueClock = clockAtTick((ENERGY_SETTLEMENT_DAYS - 1) * PHASES_PER_DAY);
    const dueState: FarmState = { ...converted.state, clock: dueClock };
    const before = buildObservation(dueState, { seed: 'so-06' });
    const row = before.diversified?.energySiteStatus?.[0];
    expect(row?.settlementDueDay).toBe(ENERGY_SETTLEMENT_DAYS);
    expect(row?.contractedFloorShare).toBe(0.4);
    expect(row?.gridExportShare).toBe(0.5);
    expect(row?.condition).toBe(100);
    expect(row?.conditionFactor).toBe(1);
    expect(row?.enablingTool).toBe('settle_energy_contracts');
    const alert = before.alerts.find(
      (entry) => entry.id === 'power:energy_settlement_due',
    );
    expect(alert?.enablingTool).toBe('settle_energy_contracts');

    const settled = settleEnergyContracts(dueState, dueClock, {
      solarMjSeasonTotal: 5_000,
    });
    expect(settled.ok).toBe(true);
    if (!settled.ok) return;
    const after = buildObservation(settled.state, { seed: 'so-06' });
    expect(
      after.alerts.some((entry) => entry.id === 'power:energy_settlement_due'),
    ).toBe(false);
    expect(after.diversified?.energySiteStatus?.[0]?.lastSettledYearIndex).toBe(
      dueState.clock.yearIndex,
    );
  });

  test('SO-07 observation omits fields the conversion gate would refuse', () => {
    const state = openState(200_000_000);
    const fieldId = state.fields[0]?.id ?? 'F-001';
    const stand = createCropStand({
      cropId: 'canola',
      baseTempC: 0,
      gddTarget: 100,
      plantingDay: 1,
      plantingYear: 0,
      populationFactor: 1,
      seedQuality: 1,
      soilClassMultiplier: 1,
      plantingFitness: 1,
      yieldPotentialPerAcre: 100,
      yieldUnit: 'bu',
    });
    const withCrop: FarmState = {
      ...state,
      fields: state.fields.map((field) =>
        field.id === fieldId ? { ...field, cropStand: stand } : field,
      ),
    };
    const cropObs = buildObservation(withCrop, { seed: 'so-07' });
    expect(
      (cropObs.diversified?.energyQuotes ?? []).some(
        (quote) => quote.fieldId === fieldId,
      ),
    ).toBe(false);

    const emptyObs = buildObservation(state, { seed: 'so-07' });
    const emptyQuotes = (emptyObs.diversified?.energyQuotes ?? []).filter(
      (quote) => quote.fieldId === fieldId,
    );
    expect(emptyQuotes.map((quote) => quote.technology).sort()).toEqual([
      'solar',
      'wind',
    ]);
    expect(emptyQuotes.every((quote) => quote.affordable)).toBe(true);
  });
});
