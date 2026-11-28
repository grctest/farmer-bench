# Verification — ration-and-FCR farmer

**Re-run metadata:** 2026-11-28; current source commit `b22a8a34`. The previous v6 deliverables were committed at `265dcc16`. All 10 deliverable files in this folder were replaced in this re-run. No source, test, config, catalog, golden/reference artifact or `lat.md/` file was modified.

## Documents read (committed-artifact)

- `lat.md/livestock-systems.md`
- `lat.md/nutrient-herd-detail.md`
- `lat.md/livestock.md`
- `lat.md/crops.md`
- `lat.md/weather.md`
- `lat.md/finance.md`
- `lat.md/tool-catalog.md`
- `lat.md/tool-plumbing.md`
- `lat.md/tools.md`
- `lat.md/tool-domains.md`
- `lat.md/navigation.md`
- `lat.md/agent-readiness.md`
- `lat.md/remediation-state.md`
- `lat.md/code-quality-improvements.md`
- `lat.md/invariants.md`
- `lat.md/scoring.md`
- `README.md`
- `CHANGELOG.md`
- `docs/reference/scripted-year-baseline.json` (lens-id check)

## Source modules read or symbol-inspected (source-verified)

- `src/farmbench/tools/livestock/livestock.ts#livestockToolEntries`
- `src/farmbench/tools/registry/inputs.ts#inputsToolEntries`
- `src/farmbench/tools/registry/foundation.ts#foundationToolEntries`
- `src/farmbench/tools/registry/observe.ts#observeToolEntries`
- `src/farmbench/tools/livestock/registry-livestock.ts#manageLivestock`
- `#feedLivestock:588-660`
- `src/farmbench/engine/livestock-ration.ts#SPECIES_RATIONS`
- `#TMR_COMPONENTS`
- `#evaluateRation`
- `#thermalBandsForDay`
- `#heatIntakeFactor`
- `#sizeWater:410`
- `#rationSwitchPenalty`
- `#assessBunkSpace`
- `#gainPerKgFeed:1309`
- `#herdRationStatus:1321`
- `src/farmbench/engine/calibrated-livestock.ts#SPECIES_LIFECYCLE_BASELINES:26-52`
- `#feedForGainKg`
- `src/farmbench/engine/livestock-growth.ts#SPECIES_GROWTH_CURVES:52-76`
- `#weightAtAgeKg`
- `src/farmbench/engine/livestock-reserves.ts#allocateSequentialShares`
- `#hungerTierForShare`
- `#thirstTierForShare`
- `#waterFreezeFraction`
- `#reserveQualityReport`
- `#reserveCoverageDays`
- `#conditionDrift`
- `#dailyMortality`
- `#NOMINAL_FEED_VALUE_CENTS_PER_KG`
- `src/farmbench/engine/livestock.ts#updateLivestock`
- `#createLivestockSystem`
- `src/farmbench/engine/livestock-husbandry.ts#herdDiscipline`
- `#assessBunkSpace-caller:505`
- `src/farmbench/engine/livestock-tick.ts#advanceHerdForTick`
- `src/farmbench/engine/livestock-tick-helpers.ts#sizeWater-caller:187`
- `src/farmbench/engine/livestock-depth.ts#feedHazard:208-251`
- `src/farmbench/engine/livestock-health.ts#feedHazardHealthFactor`
- `src/farmbench/engine/livestock-nutrition.ts#mineralBalancingDose:129`
- `#supplementMinerals`
- `#assessCopperPoisoning`
- `#applyCopperPoisoning`
- `#COPPER_TOXICITY_WITHDRAWAL_DAYS`
- `src/farmbench/engine/forage.ts#setForageBudget`
- `#forageCoverDays`
- `src/farmbench/tools/registry-work-order-forage.ts#forageToolEntries`
- `src/farmbench/engine/storage-logistics.ts#consumeInventoryQuantity`
- `src/farmbench/engine/livestock-sale-gate.ts#livestockSaleGate`
- `src/farmbench/engine/observe.ts#buildObservation`
- `src/farmbench/engine/observe-alerts.ts#herdDecisionProjection`
- `src/farmbench/engine/ledger.ts#postLedgerEntry`
- `src/farmbench/engine/scoring.ts#computeNav:757`
- `src/farmbench/engine/state/invariants.ts#assertStateInvariants`

## Method

`TOOL_REGISTRY` (`src/farmbench/tools/registry.ts:578`) → `providerVisibleTools` (:736) / `exportToolSchemas` (:802) → `availableToolsForState` (:714) → `validateToolArgs` / `normalizeToolArgKeys` → `invokeTool` → handler → engine mutation → scheduler/Night → observation → ledger/NAV → `assertStateInvariants`. Direct source reads only.
Each prior finding's exact symbol was re-opened; helper callers were searched directly to distinguish live seams from advisory-only helpers. The 2026-11-28 commits `d65e9624` and `b22a8a34` were diffed to attribute recent fixes; none of the open findings below was resolved by those two commits.

## Evidence classes used

Evidence classes: **source-verified** (current `src/` reads), **committed-artifact** (dated `lat.md/`, `README.md`, `CHANGELOG.md`, reference baseline), **historical** (prior audit text kept only as leads). No **runtime-probed** evidence: no dispatcher probe, `bun test`, check chain, script, CLI or live model provider was run. Source-derived arithmetic can establish an impossibility; it cannot establish dispatcher success.

## Re-status of prior findings

- RF-02 — STILL OPEN (source-verified + committed-artifact). No FCR lane in `V6_PERSONA_LENSES` after the 2026-11-28 commits.
- RF-03 — STILL OPEN (source-verified). Hardcoded ingredient strings retained in `livestock-depth.ts:222-251`.
- RF-04 — STILL OPEN (source-verified). No callers of `gainPerKgFeed`/`herdRationStatus` outside their defining file.
- RF-05 — STILL OPEN (source-verified). Key divergence confirmed in `livestock-growth.ts:63-76` vs `calibrated-livestock.ts:26-52`.
- RF-07 — NARROWED (re-verified). `sizeWater` is live; residual flat penalty only.
- RF-01/06 — CLOSED (re-verified). Lot debits and mineral dosing are live.

## Unresolved checks / blockers

- No fixed-seed 365-day dispatcher run was executed; terminal state, invariants and persona profitability are not runtime-probed.
- No `bun test`, check chain, script, CLI or live provider was run.
- Generic `marketLens`/`herdLens` counterfactuals price a field, not this persona's decision; they cannot establish persona viability.

## Caveat

Source snapshot only. Other agents may edit source in parallel. A source-only audit can establish a defect or an impossibility but cannot assert that a dispatcher path succeeds or that the persona is profitable on a fixed seed.
