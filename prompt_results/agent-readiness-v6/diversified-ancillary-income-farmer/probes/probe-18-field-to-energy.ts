/**
 * Fixed-seed dispatcher probe: stage-3 field-to-energy loop on seed 1.
 *
 * In-memory only; no live model provider. Exercises conversion, crop exclusion,
 * annual settlement, canonical vs alias power export, once-per-year idempotency,
 * staged-acres cropping exclusion (F18-03) and decommission payable.
 * Run from the repository root:
 *   bun prompt_results/agent-readiness-v6/diversified-ancillary-income-farmer/probes/probe-18-field-to-energy.ts
 */
import { createRun } from '../../../../src/farmbench/engine/facade.ts';
import { accountBalanceCents } from '../../../../src/farmbench/engine/ledger.ts';
import {
  createSession,
  invokeTool,
} from '../../../../src/farmbench/runner/dispatcher.ts';

type Session = ReturnType<typeof createSession>;

async function openAt(day: number, phase: 'morning' | 'afternoon' | 'evening') {
  const run = await createRun({ seed: '1' });
  const phaseIndex = phase === 'morning' ? 0 : phase === 'afternoon' ? 1 : 2;
  return createSession({
    ...run,
    state: {
      ...run.state,
      clock: {
        ...run.state.clock,
        day,
        phase,
        ticks: (day - 1) * 4 + phaseIndex,
      },
    },
  });
}

const show = (label: string, value: unknown) =>
  console.log(label, JSON.stringify(value));
const call = (s: Session, name: string, args: Record<string, unknown> = {}) =>
  invokeTool(s, name, args);
const cash = (s: Session) => s.run.state.finance.cashCents;

// 1. Full-year solar loop: convert 10 of 40 acres day 95, settle day 365,
//    export via the canonical tool, then retry the alias and both settlements.
{
  const s = await openAt(95, 'morning');
  const before = cash(s);
  const convert = await call(s, 'convert_field_to_energy', {
    fieldId: 'F-001',
    technology: 'solar',
    acres: 10,
  });
  const cd = convert.data as Record<string, unknown>;
  show('CONVERT_SOLAR', {
    code: convert.code,
    acres: cd['acres'],
    staged: cd['staged'],
    capitalCents: cd['capitalCents'],
    annualRevenueCents: cd['annualRevenueCents'],
    decommissionLiabilityCents: cd['decommissionLiabilityCents'],
    navDeltaCents: cd['navDeltaCents'],
    cashDelta: cash(s) - before,
    energyUse: s.run.state.fields[0].energyUse,
    structures: s.run.state.structures.map((x) => x.id),
  });

  const plant = await call(s, 'plant_field', {
    fieldId: 'F-001',
    cropId: 'corn',
    seedUnits: 400000,
  });
  show('PLANT_ON_ENERGY_FIELD', { code: plant.code, data: plant.data });

  const early = await call(s, 'settle_energy_contracts', {});
  show('SETTLE_EARLY', { code: early.code, data: early.data });

  s.run = {
    ...s.run,
    state: {
      ...s.run.state,
      clock: { ...s.run.state.clock, day: 365, phase: 'evening', ticks: 1458 },
    },
  } as typeof s.run;
  const settle = await call(s, 'settle_energy_contracts', {});
  const sd = settle.data as Record<string, unknown>;
  show('SETTLE_DAY365', {
    code: settle.code,
    revenueCents: sd['revenueCents'],
    kwhGenerated: sd['kwhGenerated'],
    contractedKwh: sd['contractedKwh'],
    exportKwh: sd['exportKwh'],
    exportTariffCentsPerKwh: sd['exportTariffCentsPerKwh'],
  });

  const exportCanonical = await call(s, 'sell_power_export', {});
  show('SELL_POWER_EXPORT', {
    code: exportCanonical.code,
    exportKwh: (exportCanonical.data as Record<string, unknown>)?.['exportKwh'],
    creditCents: (exportCanonical.data as Record<string, unknown>)?.[
      'creditCents'
    ],
    ignoredArgs: (exportCanonical.data as Record<string, unknown>)?.[
      'ignoredArgs'
    ],
  });
  const exportAlias = await call(s, 'settle_power_export', {});
  show('SETTLE_POWER_EXPORT_ALIAS_AFTER', { code: exportAlias.code });
  const settleAgain = await call(s, 'settle_energy_contracts', {});
  show('SETTLE_ENERGY_AGAIN', { code: settleAgain.code });
}

// 2. Staged conversion (F18-03): convert 5 of 40 acres, then try to plant.
{
  const s = await openAt(95, 'morning');
  const convert = await call(s, 'convert_field_to_energy', {
    fieldId: 'F-001',
    technology: 'wind',
    acres: 5,
  });
  const cd = convert.data as Record<string, unknown>;
  show('STAGED_CONVERT', {
    code: convert.code,
    acres: cd['acres'],
    staged: cd['staged'],
    capitalCents: cd['capitalCents'],
    annualRevenueCents: cd['annualRevenueCents'],
  });
  const plant = await call(s, 'plant_field', {
    fieldId: 'F-001',
    cropId: 'corn',
    seedUnits: 400000,
  });
  show('STAGED_PLANT_REMAINING', { code: plant.code, data: plant.data });
}

// 3. Retirement: energy, decommission discharge, repeat retirement.
{
  const s = await openAt(95, 'morning');
  await call(s, 'convert_field_to_energy', {
    fieldId: 'F-001',
    technology: 'solar',
    acres: 10,
  });
  const payableBefore = accountBalanceCents(
    s.run.state.ledger,
    'accounts_payable',
  );
  const retire = await call(s, 'retire_enterprise', { target: 'energy' });
  show('RETIRE_ENERGY', {
    code: retire.code,
    data: retire.data,
    structuresAfter: s.run.state.structures.map((x) => x.id),
    energyUseAfter: s.run.state.fields[0].energyUse ?? null,
    payableBeforeCents: payableBefore,
  });
  const again = await call(s, 'retire_enterprise', { target: 'energy' });
  show('RETIRE_ENERGY_AGAIN', { code: again.code });
}

// 4. Lien check: pledge energy site then settle must refuse.
{
  const s = await openAt(95, 'morning');
  await call(s, 'convert_field_to_energy', {
    fieldId: 'F-001',
    technology: 'solar',
    acres: 10,
  });
  const siteId = s.run.state.extendedSystems?.diversified?.energySites?.[0]?.id;
  const pledge = await call(s, 'pledge_collateral', { collateralId: siteId });
  s.run = {
    ...s.run,
    state: {
      ...s.run.state,
      clock: { ...s.run.state.clock, day: 365, phase: 'evening', ticks: 1458 },
    },
  } as typeof s.run;
  const settle = await call(s, 'settle_energy_contracts', {});
  show('LIEN_SETTLE_BLOCK', {
    siteId,
    pledgeCode: pledge.code,
    settleCode: settle.code,
    data: settle.data,
  });
}
