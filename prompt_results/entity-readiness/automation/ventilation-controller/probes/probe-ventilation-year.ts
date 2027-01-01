/**
 * Fixed-seed 365-night probe for the ventilation_controller entity audit.
 *
 * Uses seed `farmbench`, ruleset `realism_v1`, the canonical opening state
 * (60-head layer herd H-001 with health lowered to 80 so the frost effect has
 * observable headroom), buys one ventilation_controller and binds it to an
 * enabled `frost_heater` rule. Verifies the real Night loop, persisted health
 * and condition, upkeep postings and end-of-year invariants.
 *
 * Run: bun prompt_results/entity-readiness/automation/ventilation-controller/probes/probe-ventilation-year.ts
 */
import { loadCatalogBundle } from '../../../../../src/farmbench/catalog/loader.ts';
import { createRun } from '../../../../../src/farmbench/engine/facade.ts';
import {
  buyAutomationAsset,
  sellAutomationAsset,
  serviceAutomationAsset,
  automationServiceObservation,
} from '../../../../../src/farmbench/engine/automation-assets.ts';
import { runNightAutomations } from '../../../../../src/farmbench/engine/automation.ts';
import { assertStateInvariants } from '../../../../../src/farmbench/engine/state/invariants.ts';

const catalog = await loadCatalogBundle();
const run0 = await createRun({ seed: 'farmbench', rulesetId: 'realism_v1' });
const base = {
  ...run0.state,
  livestock: run0.state.livestock.map((herd) =>
    herd.id === 'H-001'
      ? { ...herd, healthPct: 80, housing: 'confined' as const }
      : herd,
  ),
};
const bought = buyAutomationAsset(
  base,
  'ventilation_controller',
  undefined,
  base.clock,
);
if (!bought.ok) throw new Error(`buy failed: ${bought.code}`);
let state = {
  ...bought.state,
  automation: {
    rules: [
      {
        id: 'AUTO-frost_heater',
        kind: 'frost_heater' as const,
        assetId: bought.state.extendedSystems?.automationAssets?.assets[0]?.id,
        enabled: true,
        createdYearIndex: base.clock.yearIndex,
        createdDay: base.clock.day,
      },
    ],
  },
};
const assetId = state.extendedSystems?.automationAssets?.assets[0]?.id;
let appliedNights = 0;
let powerBlocked = 0;
const healthStart = state.livestock[0]?.healthPct ?? 100;
const startCash = state.finance.cashCents;
for (let day = 1; day <= 365; day += 1) {
  const clock = {
    ...state.clock,
    day,
    phase: 'night' as const,
    ticks: (day - 1) * 4 + 3,
  };
  const night = runNightAutomations({ ...state, clock }, clock, 'farmbench');
  if (night.executions.some((forNight) => forNight.applied && forNight.kind === 'frost_heater')) {
    appliedNights += 1;
  }
  if (night.executions.some((forNight) => forNight.reason === 'power_unavailable')) {
    powerBlocked += 1;
  }
  state = night.state;
  const condition = state.extendedSystems?.automationAssets?.assets[0]?.conditionPct ?? 0;
  if (condition <= 50) {
    const serviced = serviceAutomationAsset(state, assetId!, { ...state.clock, day });
    if (serviced.ok) state = serviced.state;
  }
}
const endAsset = state.extendedSystems?.automationAssets?.assets[0];
console.log(
  JSON.stringify(
    {
      seed: 'farmbench',
      ruleset: base.runConfig?.rulesetId,
      days: 365,
      appliedNights,
      powerBlocked,
      healthStart,
      healthEnd: state.livestock[0]?.healthPct,
      conditionEnd: endAsset?.conditionPct,
      cashAfterPurchase: startCash,
      cashEnd: state.finance.cashCents,
      cashDelta: state.finance.cashCents - startCash,
      service: automationServiceObservation(state).assets[0],
    },
    null,
    2,
  ),
);
assertStateInvariants(state, { grainHandling: catalog.grainHandling });
const sold = sellAutomationAsset(state, assetId!, state.clock);
console.log(
  JSON.stringify(
    {
      resaleOk: sold.ok,
      resaleProceeds: sold.ok ? sold.costCents : null,
      invariantCheck: 'PASS',
    },
    null,
    2,
  ),
);
