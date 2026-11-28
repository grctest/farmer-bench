# Verification — welfare-premium farmer

**Re-run metadata:** 2026-11-28; current source commit `b22a8a34`. The previous v6 deliverables were committed at `265dcc16`. All 10 deliverable files in this folder were replaced in this re-run. No source, test, config, catalog, golden/reference artifact or `lat.md/` file was modified.

## Documents read (committed-artifact)

- `lat.md/livestock-systems.md`
- `lat.md/community-welfare.md`
- `lat.md/livestock.md`
- `lat.md/enterprise-economics.md`
- `lat.md/compliance-trade.md`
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

- `src/farmbench/engine/livestock-welfare.ts#welfareBand:69`
- `#welfarePremiumMultiplier`
- `#WELFARE_MINIMUM_STANDARD:20`
- `#herdWelfare`
- `#farmWelfare`
- `#farmMeetsWelfareStandard:275`
- `#transportWelfare`
- `src/farmbench/engine/care.ts#CARE_TASK_SPECS`
- `#daysSinceFed`
- `#careStatus`
- `#herdIsNeglected`
- `#creditCareReserves:456`
- `src/farmbench/tools/registry/animal-care.ts#animalCareToolEntries`
- `src/farmbench/tools/registry/workforce.ts#workforceToolEntries`
- `src/farmbench/engine/livestock-husbandry.ts#herdDiscipline`
- `#dystociaAtCalving`
- `#shearingYield`
- `#shearReliefActive`
- `src/farmbench/engine/livestock-ration.ts#dystociaRisk`
- `src/farmbench/engine/routine-husbandry.ts#applyRoutineProcedure`
- `src/farmbench/engine/housing.ts#HOUSING_GUIDE_MATRIX`
- `#HOUSING_KINDS`
- `#HOUSING_FULL`
- `#checkHousingCapacity`
- `src/farmbench/engine/housing-grazing.ts#AU_PER_HEAD_BY_SPECIES`
- `#stockingDensityAuHa`
- `#overstockingConditionPenalty`
- `#overstockingMortalityUplift`
- `#grazingDaysAvailable`
- `src/farmbench/tools/registry/housing.ts#housingToolEntries`
- `src/farmbench/tools/livestock/registry-livestock-sales.ts#sellLivestockProduct:356`
- `src/farmbench/engine/livestock-sale-gate.ts#livestockSaleGate`
- `src/farmbench/engine/livestock-processing.ts#processorDeliveryAcceptance`
- `#processorTransportSettlement`
- `#processorPickupFromSale`
- `#auctionSale`
- `#DELIVERY_WELFARE_FLOOR:276`
- `src/farmbench/engine/livestock-health.ts:289,313,344`
- `src/farmbench/engine/livestock.ts:622-635`
- `src/farmbench/tools/registry/markets.ts#marketsToolEntries`
- `src/farmbench/tools/livestock/registry-livestock.ts#manageLivestock`
- `src/farmbench/engine/observe.ts#buildObservation`
- `src/farmbench/engine/observe-alerts.ts#herdDecisionProjection`
- `src/farmbench/engine/ledger.ts#postLedgerEntry`
- `src/farmbench/engine/scoring.ts#computeNav`
- `src/farmbench/engine/state/invariants.ts#assertStateInvariants`

## Method

`TOOL_REGISTRY` (`src/farmbench/tools/registry.ts:578`) → `providerVisibleTools` (:736) / `exportToolSchemas` (:802) → `availableToolsForState` (:714) → `validateToolArgs` / `normalizeToolArgKeys` → `invokeTool` → handler → engine mutation → scheduler/Night → observation → ledger/NAV → `assertStateInvariants`. Direct source reads only.
Each prior finding's exact symbol was re-opened; helper callers were searched directly to distinguish live seams from advisory-only helpers. The 2026-11-28 commits `d65e9624` and `b22a8a34` were diffed to attribute recent fixes; none of the open findings below was resolved by those two commits.

## Evidence classes used

Evidence classes: **source-verified** (current `src/` reads), **committed-artifact** (dated `lat.md/`, `README.md`, `CHANGELOG.md`, reference baseline), **historical** (prior audit text kept only as leads). No **runtime-probed** evidence: no dispatcher probe, `bun test`, check chain, script, CLI or live model provider was run. Source-derived arithmetic can establish an impossibility; it cannot establish dispatcher success.

## Re-status of prior findings

- WP-02 — STILL OPEN (source-verified + committed-artifact). No welfare-building lane after the 2026-11-28 commits; the committed lens still prices the field directly.
- WP-03 — STILL OPEN (source-verified). Local floor constant retained at `livestock-health.ts:289`.
- WP-04 — STILL OPEN (source-verified). `livestock.ts:627-635` still passes average `healthPct`.
- WP-05 — STILL OPEN (source-verified). Stale header comment retained in `housing-grazing.ts:2-7`.
- WP-01 — CLOSED (re-verified). Care feed is inventory-backed with balanced posting.

## Unresolved checks / blockers

- No fixed-seed 365-day dispatcher run was executed; terminal state, invariants and persona profitability are not runtime-probed.
- No `bun test`, check chain, script, CLI or live provider was run.
- Generic `marketLens`/`herdLens` counterfactuals price a field, not this persona's decision; they cannot establish persona viability.

## Caveat

Source snapshot only. Other agents may edit source in parallel. A source-only audit can establish a defect or an impossibility but cannot assert that a dispatcher path succeeds or that the persona is profitable on a fixed seed.
