# Verification — ration-and-FCR farmer (current-source re-run, 2026-11-29)

Current source commit `b170effb` (HEAD); prior deliverables at `b22a8a34`. All 10 files in this folder were replaced. No source, test, config, catalog, golden/reference artifact or `lat.md/` file was modified.

## Documents read (committed-artifact)

`lat.md/livestock-systems.md`, `lat.md/nutrient-herd-detail.md`, `lat.md/livestock.md`, `lat.md/crops.md`, `lat.md/weather.md`, `lat.md/finance.md`, `lat.md/tool-catalog.md`, `lat.md/tool-plumbing.md`, `lat.md/tools.md`, `lat.md/tool-domains.md`, `lat.md/navigation.md`, `lat.md/agent-readiness.md`, `lat.md/remediation-state.md`, `lat.md/code-quality-improvements.md`, `lat.md/v6-remediation.md`, `README.md`, `CHANGELOG.md`, `docs/reference/scripted-year-baseline.json`.

## Source modules read or symbol-inspected (source-verified)

`tools/livestock/livestock.ts#livestockToolEntries`; `tools/registry/inputs.ts#inputsToolEntries`; `tools/registry/foundation.ts#foundationToolEntries`; `tools/registry/observe.ts#observeToolEntries`; `tools/livestock/registry-livestock.ts#manageLivestock/#feedLivestock`; `engine/livestock-ration.ts#SPECIES_RATIONS/#TMR_COMPONENTS/#evaluateRation/#thermalBandsForDay/#heatIntakeFactor/#sizeWater:410/#rationSwitchPenalty/#assessBunkSpace/#gainPerKgFeed:1309/#herdRationStatus:1321`; `engine/calibrated-livestock.ts#SPECIES_LIFECYCLE_BASELINES:26-52/#feedForGainKg`; `engine/livestock-growth.ts#SPECIES_GROWTH_CURVES:63-76/#weightAtAgeKg`; `engine/livestock-reserves.ts#allocateSequentialShares/#hungerTierForShare/#thirstTierForShare/#waterFreezeFraction/#reserveQualityReport/#reserveCoverageDays/#conditionDrift/#dailyMortality/#NOMINAL_FEED_VALUE_CENTS_PER_KG`; `engine/livestock.ts#updateLivestock/#createLivestockSystem`; `engine/livestock-tick.ts#advanceHerdForTick:1070`; `engine/livestock-tick-helpers.ts:187`; `engine/livestock-husbandry.ts#herdDiscipline:482-505`; `engine/livestock-depth.ts#feedHazard:205-251/#feedHazardTrigger`; `engine/livestock-health.ts#feedHazardHealthFactor`; `engine/livestock-nutrition.ts#mineralBalancingDose/#supplementMinerals/#assessCopperPoisoning/#COPPER_TOXICITY_WITHDRAWAL_DAYS`; `engine/forage.ts#setForageBudget/#forageCoverDays/#applyForageWorkOrderCompletion`; `engine/storage-logistics.ts#consumeInventoryQuantity`; `engine/livestock-sale-gate.ts#livestockSaleGate`; `engine/observe.ts#buildObservation`; `engine/observe-alerts.ts#herdDecisionProjection/#noticeEnablingTool/#namedDeadlines`; `engine/ledger.ts#postLedgerEntry`; `engine/scoring.ts#computeNav`; `engine/state/invariants.ts#assertStateInvariants`; `validity/persona-lanes.ts#REAL_TOOL_PERSONA_LENSES`; `runner/lifecycle-drivers-environmental.ts:1746`; `runner/scenario-library.ts#runV6PersonaCounterfactuals`.

## Method

`TOOL_REGISTRY` → provider/schema export → `availableToolsForState` → validation/normalization → `invokeTool` → handler → engine mutation → Night herd pass → observation → ledger/NAV → invariants. Direct reads only; each prior finding's exact symbol re-opened at `b170effb`.

## Evidence classes used

**source-verified**, **committed-artifact**, **historical** only. No **runtime-probed** evidence (no dispatcher probe, `bun test`, check chain, script, CLI or live provider).

## Re-status of prior findings

- RF-02 — **RESOLVED** (lane `v6-ration-fcr-farmer` now exists at `persona-lanes.ts:42`; it is a `proxy:true` 90-day synthetic-lot lane, not a feed-conversion-priced lane).
- RF-03/04/05/07 — **STILL OPEN/NARROWED** (re-read at `b170effb`).
- RF-01/06 — **RESOLVED/CLOSED** (re-verified).

## Unresolved checks / blockers

- No fixed-seed 365-day dispatcher run; terminal state, gain/FCR and persona profitability not runtime-probed.
- No `bun test`, check chain, script, CLI or live provider run.
- The proxy persona lane prices a synthetic lot, not ration scoring; it cannot establish feed-efficiency profitability.

## Caveat

Source snapshot only at `b170effb`; parallel edits possible. Source-only audit can establish defects, not dispatcher success or persona profitability.

## Renewal verification

Renewed 2026-11-30. Exact source reads used: `src/farmbench/engine/calibrated-livestock.ts#normalizeCalibratedSpeciesId`, `src/farmbench/engine/livestock-husbandry.ts#DISPOSAL_COMPOUND_DEADLINE_DAYS`, `src/farmbench/engine/livestock-sale-gate.ts#procedureAdjustedSaleCents`; changed files `src/farmbench/engine/livestock-nutrition.ts`, `src/farmbench/engine/livestock-ration.ts`, `src/farmbench/engine/livestock-husbandry.ts`, `src/farmbench/engine/livestock-sale-gate.ts`. Each still-open finding's symbol was re-opened in current `src/` and each resolved finding was confirmed closed at the symbol recorded in `findings-and-fixes.md`. No live model provider, public-dispatcher probe, `bun test`, or full check suite was run; no source, test, plan, config, or `lat.md/` file was modified.
