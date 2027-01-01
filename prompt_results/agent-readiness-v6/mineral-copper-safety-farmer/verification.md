# Verification

Re-verified on **2026-12-29** against the current `src/` and `lat.md/` tree. No runtime probe, no `bun test`, and no full check chain was run. All claims are `source-verified` unless noted.

## Method

1. Read all non-test Markdown directly under `lat.md/` (excluding `lat.md/tests/**` and `lat.md/.cache/**`), plus root `README.md` and `CHANGELOG.md`.
2. Traced the live code paths from `TOOL_REGISTRY` → `providerVisibleTools`/`exportToolSchemas` → `availableToolsForState` → `validateToolArgs`/`normalizeToolArgKeys` → `invokeTool` → handler → engine → Night tick → observation → ledger/scoring → invariants.
3. Built the registry read-only (`bun -e` importing `TOOL_REGISTRY`, `exportToolSchemas`, `validateToolArgs`) to confirm the actual provider schema and boundary validation. This is a schema/validator check, not a fixed-seed dispatcher probe.
4. Used prior report text only as a lead; re-checked each lead against current source.

## Fixed evidence inputs

| Field | Value |
|---|---|
| Horizon | 365 days / 1,460 ticks |
| Ruleset | `realism_v1` (`run-config.ts#resolveRunConfig`) |
| Config id | `standard` |
| Opening scenario | `STARTING_CASH_CENTS = 10,000,000`; one layer herd `H-001` (60 head); no mineral lots; no sheep herd |
| Livestock detail default | `individual` |
| Seed | No fixed-seed probe executed |

## Source symbol anchors

| Anchor | File | Symbol | Exported | Check |
|---|---|---|---|---|
| `livestock-nutrition.ts#mineralBalancingDose` | yes | yes | yes | re-verified |
| `livestock-nutrition.ts#applyMineralTick` | yes | yes | yes | re-verified |
| `livestock-nutrition.ts#supplementMinerals` | yes | yes | yes | re-verified |
| `livestock-nutrition.ts#setMineralDeficiencies` | yes | yes | yes | re-verified |
| `livestock-nutrition.ts#mineralStatus` | yes | yes | yes | re-verified |
| `livestock-nutrition.ts#mineralBalanceReport` | yes | yes | yes | re-verified |
| `livestock-nutrition.ts#assessCopperPoisoning` | yes | yes | yes | re-verified |
| `livestock-nutrition.ts#assessCopperRisk` | yes | yes | yes | re-verified |
| `livestock-nutrition.ts#applyCopperPoisoning` | yes | yes | yes | re-verified |
| `livestock-nutrition.ts#COPPER_TOXICITY_WITHDRAWAL_DAYS` | yes | yes | yes | value `28` |
| `livestock-nutrition.ts#COPPER_DOSING_PER_HEAD_CAP` | yes | yes | yes | value `100` |
| `livestock-nutrition.ts#applyNightlyCopperDose` | yes | yes | yes | live tick caller in `livestock-tick.ts` |
| `livestock-nutrition.ts#copperWithdrawalUntilDay` | yes | yes | yes | used by individual branch |
| `livestock-depth.ts#bodyConditionScore` | yes | yes | yes | re-verified |
| `livestock-depth.ts#bcsTrend` | yes | yes | yes | re-verified |
| `livestock-depth.ts#feedHazardTrigger` | yes | yes | yes | live caller `feedHazardLotNotice` |
| `livestock-health.ts#feedHazardHealthFactor` | yes | yes | yes | live tick caller |
| `livestock-health.ts#withdrawalTicksRemaining` | yes | yes | yes | re-verified |
| `livestock-reserves.ts#conditionDrift` | yes | yes | yes | re-verified |
| `livestock-reserves.ts#dailyMortality` | yes | yes | yes | re-verified |
| `livestock-ration.ts#assessFeedHazard` | yes | yes | yes | live feed-handler caller |
| `livestock-tick.ts#advanceHerdForTick` | yes | yes | yes | re-verified |
| `registry-livestock-followups.ts#manageLivestockFollowups` | yes | yes | yes | **current owner**; the prompt's `registry-livestock.ts` path is stale |
| `registry-livestock.ts#manageLivestock` | yes | yes | yes | re-verified |
| `w3-read-tools.ts#w3ReadToolEntries` | yes | yes | yes | includes `assessMineralStatusTool`, `assessCopperRiskTool` |
| `animal-care.ts#animalCareToolEntries` | yes | yes | yes | includes `get_welfare_report`, `track_condition` |
| `livestock-sale-gate.ts#livestockSaleGate` | yes | yes | yes | single gate authority |
| `observe.ts#buildObservation` | yes | yes | yes | re-verified |
| `observe-views.ts` / `observe-alerts.ts` | yes | yes | yes | mineral/copper readouts |
| `ledger.ts#postLedgerEntry` | yes | yes | yes | re-verified |
| `scoring.ts#scoreFarmRun` | yes | yes | yes | re-verified |
| `zone-observability.ts#livestockNavValueCents` | yes | yes | yes | re-verified |
| `state/invariants.ts#assertStateInvariants` | yes | yes | yes | re-verified |

## Registry / schema checks

| Check | Result | Evidence class |
|---|---|---|
| Duplicate tool names in `TOOL_REGISTRY` | none | source-verified |
| `assess_mineral_status`, `assess_copper_risk`, `manage_livestock`, `get_herd_status`, `get_welfare_report`, `track_condition` single entries | yes | source-verified |
| `providerVisibleTools` includes `assess_mineral_status` and `assess_copper_risk` | yes | source-verified |
| `manage_livestock` schema admits `inventory_lot`/`inventoryLotId`, `quantity_kg`/`quantityKg`, `deficiency_flags`, `clear_deficiencies` | yes | source-verified |
| `assess_copper_risk` schema admits `herd_id`/`herdId`, `product_id`/`productId` but **not** `quantityKg`/`quantity_kg`/`quantity` | gap (F-01) | source-verified |
| `validateToolArgs(assess_copper_risk, {herdId, productId, quantityKg:10})` | `ok:false`, "must NOT have additional properties" | source-verified (validator run) |
| `validateToolArgs(assess_copper_risk, {herdId, productId})` | `ok:true`; handler would return `VALIDATION_ERROR` (missing positive quantity) | source-verified (validator run) |
| `manage_livestock` with `action: 'minerals'`, `herdId`, `inventoryLotId`, `quantityKg` | `ok:true` | source-verified (validator run) |
| `manage_livestock` with `action: 'set_mineral_deficiencies'`, `deficiencyFlags` | `ok:true` | source-verified (validator run) |
| `manage_livestock` with `action: 'feed'`, `allowHazard: true` | `ok:false`, "must NOT have additional properties" (F-08) | source-verified (validator run) |

## lat.md references

| Reference | Resolved |
|---|---|
| `lat.md/livestock-systems.md` (Nutrition and growth; Disease and health; Movement, processing, reportables) | yes |
| `lat.md/nutrient-herd-detail.md` (Body condition and hazards; Reserves and mortality) | yes |
| `lat.md/livestock.md` (Herds; Detail levels) | yes |
| `lat.md/compliance-trade.md` (Food safety; Chain audit and verification) | yes |
| `lat.md/finance.md`, `lat.md/finance-night.md` | yes |
| `lat.md/scoring.md` (NAV and outcomes; Single-authority valuation adjustments) | yes |
| `lat.md/tool-catalog.md`, `lat.md/tool-plumbing.md` | yes |
| `lat.md/validity-evidence.md#Coverage and methodology` | yes |
| `lat.md/lat.md`, `lat.md/provenance-integrity.md` | yes |

## Negative evidence / limits

- No fixed-seed public-dispatcher probe or 365-day season was run (no operator authorization). Runtime success is **not** claimed for any path.
- No `bun test`, full check chain, or live model provider was executed.
- The `lat.md/tool-catalog.md` and `lat.md/tool-plumbing.md` symbol paths for `manageLivestockFollowups` are stale (`registry-livestock.ts`); the live owner is `registry-livestock-followups.ts`.
- Arithmetic claims (daily mineral cost, dose curve values) are source-derived, not profitability evidence.
- Source was not modified; no tests, catalogs, configuration or `lat.md/` files were touched.


## Remediation verification (2026-12-31)

Re-verified the implemented fixes with targeted commands only (no full suite, no directory-wide sweeps, no whole-repo type checks).

| Command | Result |
|---|---|
| `bun test tests/unit/agent-readiness-v6-mineral-copper-safety-farmer.test.ts` | 12 pass, 0 fail (F-01..F-08 regressions) |
| `bun test tests/unit/engine/chunk-t6-copper.test.ts` | 9 pass, 0 fail (stale 101-head contract updated to `WITHDRAWAL_BLOCKED`) |
| `bun test tests/unit/engine/copper-herd-projection.test.ts` | 3 pass, 0 fail |
| `bun test tests/unit/agent-readiness-v6-colostrum-neonatal.test.ts` | 23 pass, 0 fail |
| `bun test tests/unit/w3-read-tools.test.ts` | 11 pass, 0 fail |
| `bun test tests/unit/entity-readiness/animals-sheep.test.ts` | 35 pass, 0 fail |
| `bunx biome check` on all touched source and test files | 0 errors, warnings only (pre-existing) |

### Source-schema checks (built registry, read-only)

- `assess_copper_risk` schema props now include `herdId`, `herd_id`, `productId`, `product_id`, `quantityKg`, `quantity_kg`.
- `validateToolArgs(assess_copper_risk, {herdId, productId, quantityKg:10})` → `ok:true`; missing quantity → schema rejection.
- `validateToolArgs(manage_livestock, {action:'feed', ..., allowHazard:true, allowIncompleteRation:true, rationPolicy:'strict'})` → `ok:true`.

### Limits

- No fixed-seed 365-day public-dispatcher probe was run; economic viability remains unprobed.
- `bunx lat check` was attempted; it reports pre-existing repo-wide failures (286 errors across unrelated lat sections). The two lat anchors affected by this remediation were updated (`lat.md/livestock-systems.md` cap/disclosure wording; `lat.md/tests/unit-engine.md` T6 cap boundary section title) and no longer appear in the lat error list for this change.
- `bun test tests/sale-lineage.test.ts` fails at module init with `ReferenceError: Cannot access 'communityToolEntries' before initialization` (`src/farmbench/tools/registry.ts:201`); reproducible from `community.ts` import cycle outside this report's scope and unrelated to the changed files.
