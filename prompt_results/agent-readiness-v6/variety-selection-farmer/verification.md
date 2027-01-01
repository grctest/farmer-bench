# Verification

Static re-verification on **2026-12-29** against the current `src/` and `lat.md/` tree, plus two
pure, non-mutating boundary reads (`exportToolSchemas` / `validateToolArgs`). No dispatcher probe,
no `bun test`, no check chain, no live provider.

## Source symbol anchors

Every anchor named in the prompt was checked for file presence, symbol presence, export status and
identifier occurrences across `src/farmbench/`.

| Anchor | File | Symbol | Exported | Occ. in src |
|---|---|---|---|---|
| `tools/registry/observe.ts#observeToolEntries` | yes | yes | yes | 5 |
| `engine/varieties.ts#rankVarieties` | yes | yes | yes | 7 |
| `engine/varieties.ts#varietiesForCrop` | yes | yes | yes | 17 |
| `tools/registry/inputs.ts#inputsToolEntries` | yes | yes | yes | 3 |
| `engine/input-market.ts#placeInputOrder` | yes | yes | yes | 5 |
| `engine/input-market.ts#seedOrderDepositCents` | yes | yes | yes | 2 |
| `engine/input-market.ts#seedOrderRefugeCheck` | yes | yes | yes | 4 |
| `engine/input-market.ts#supplierOrderFill` | yes | yes | yes | **1 (declaration only)** |
| `engine/input-market.ts#SUPPLIER_PRICE_SHOCK_PROBABILITY` | yes | yes | yes | 4 |
| `engine/input-market.ts#SUPPLIER_STRIKE_PROBABILITY` | yes | yes | yes | 4 |
| `engine/input-market.ts#INPUT_STOCK_CAPS` | yes | yes | yes | 4 |
| `catalog/varieties.ts#seedProductIdForVariety` | yes | yes | yes | 3 |
| `catalog/varieties.ts#varietyIdFromSeedProductId` | yes | yes | yes | 4 |
| `catalog/varieties.ts#varietyOrderAvailability` | yes | yes | yes | 4 |
| `catalog/varieties.ts#varietySeedCostCentsPerAcre` | yes | yes | yes | 4 |
| `tools/registry/field-work.ts#fieldWorkToolEntries` | yes | yes | yes | 3 |
| `tools/registry-work-order-planting.ts#createPlantingWorkOrder` | yes | yes | yes | 5 |
| `tools/registry-work-orders.ts#maybeActivateCropWorkOrder` | yes | yes | yes | 14 |
| `tools/registry-work-order-zones.ts#bindRunnableCropWorkOrder` | yes | yes | yes | 3 |
| `engine/crop-completion.ts#applyCropWorkOrderCompletion` | yes | yes | yes | 11 |
| `engine/specialty-contracts.ts#refugeComplianceMet` | yes | yes | yes | 7 |
| `engine/specialty-contracts.ts#REFUGE_REQUIRED_PCT` | yes | yes | yes | 5 |
| `engine/specialty-contracts.ts#cleanoutHoursRequired` | yes | yes | yes | 14 |
| `engine/specialty-contracts.ts#stewardshipAudit` | yes | yes | yes | 16 |
| `engine/specialty-contracts.ts#seedSkuGateMet` | yes | yes | yes | 7 |
| `tools/registry/markets-specialty.ts#specialtyMarketToolEntries` | yes | yes | yes | 3 |
| `engine/input-market.ts#relicenseSeedLot` | yes | yes | yes | 3 |
| `engine/soil-grading.ts#soilClassYieldMultiplier` | yes | yes | yes | 15 |
| `engine/soil-grading.ts#SOIL_CLASS_YIELD_MULT` | yes | yes | yes | 3 |
| `engine/soil-grading.ts#compactionUplift` | yes | yes | yes | 7 |
| `engine/soil-grading.ts#compactionYieldFactor` | yes | yes | yes | 4 |
| `engine/soil-grading.ts#LIME_STALE_SEASONS` | yes | yes | yes | 5 |
| `engine/soil-grading.ts#limeStalenessYieldFactor` | yes | yes | yes | 2 |
| `engine/soil-grading.ts#stoneDamageProbability` | yes | yes | yes | 8 |
| `engine/yield.ts#yieldPotential` | yes | yes | yes | 174 |
| `engine/yield.ts#soilMemoryYieldFactor` | yes | yes | yes | 5 |
| `catalog/seed-populations.ts#seedRateSeedsPerAcre` | yes | yes | yes | 9 |
| `engine/observe.ts#buildObservation` | yes | yes | yes | 23 |
| `engine/observe-alerts.ts#fieldDecisionProjection` | yes | yes | yes | 4 |
| `engine/observe-alerts.ts#noticeEnablingTool` | yes | yes | yes | 11 |
| `engine/ledger.ts#postLedgerEntry` | yes | yes | yes | 516 |
| `engine/scoring.ts#computeNav` | yes | yes | yes | 43 |
| `engine/state/invariants.ts#assertStateInvariants` | yes | yes | yes | 28 |

All 43 anchors resolve. `supplierOrderFill` has no production caller in `src/` (tests only) →
F-VS-06.

## Pure boundary reads (non-mutating)

Run with `bun -e` against the live `TOOL_REGISTRY`; they exercise schema construction and
`validateToolArgs` only.

| Call | Result | Implication |
|---|---|---|
| `validateToolArgs('get_variety_ranking', {crop_id:'corn', remainingGdd:900})` | `ok:false` | F-VS-01 |
| `validateToolArgs('get_variety_ranking', {crop_id:'corn', frostRisk:0.2})` | `ok:false` | F-VS-01 |
| `validateToolArgs('get_variety_ranking', {crop:'corn'})` | `ok:false` | F-VS-01 (crop alias) |
| `validateToolArgs('get_variety_ranking', {crop_id:'corn', field_id:'F1'})` | `ok:true` | stage 1/2 field arg reachable |
| `validateToolArgs('get_soil_report', {field_id:'F1'})` | `ok:false` | F-VS-02 |
| `validateToolArgs('get_soil_status', {field_id:'F1'})` | `ok:true` | alias workaround reachable |
| `validateToolArgs('plant_field', {fieldId:'F1', cropId:'corn', seedUnits:100, seedLotId:'L1'})` | `ok:true` | required alternatives + aliases reachable |
| `validateToolArgs('order_input', {product:'seed-corn', quantity:100, variety:'corn-105rm', refugeAcres:20, refugeTotalAcres:100})` | `ok:true` | ordering aliases reachable |
| `validateToolArgs('relicense_seed', {seedLotId:'L1'})` / `{seed_lot_id:'L1'}` | `ok:true` | recovery reachable |
| `validateToolArgs('record_isolation', {field_id:'F1', distanceM:60})` | `ok:true` | isolation reachable |
| `validateToolArgs('file_specialty_document', {contract_id:'C1', document:'isolation_record'})` | `ok:true` | documents reachable |

## lat.md references

| Reference | Resolved |
|---|---|
| `lat.md/enterprise-economics.md` | yes |
| `lat.md/crops.md` | yes |
| `lat.md/machinery-labor.md` | yes |
| `lat.md/compliance-trade.md` | yes |
| `lat.md/marketing-channels.md` | yes |
| `lat.md/tool-catalog.md` | yes |
| `lat.md/tool-plumbing.md` | yes |
| `lat.md/tools.md` | yes |
| `lat.md/tool-domains.md` | yes |
| `lat.md/lat.md` | yes |
| `lat.md/provenance-integrity.md` | yes |

## Evidence-class ledger

| Class | Used for |
|---|---|
| `source-verified` | every file/symbol trace, ledger, scheduler, observation and invariant claim |
| `runtime-probed (pure boundary read)` | the schema acceptance table above only |
| `committed-artifact` | not used as proof in this pass |
| `historical` | VS-01 / VS-02 prior statuses (re-derived in `findings-and-fixes.md`) |

## Summary

- Anchors checked: 43; missing: 0; unexported: 0; zero-caller: 1 (`supplierOrderFill`).
- Provider-schema boundary defects: 2 High (F-VS-01, F-VS-02) established by boundary read.
- Open: 3 High total (F-VS-01, F-VS-02, F-VS-03), 3 Medium (VS-01, F-VS-04, F-VS-05), 5 Low.
- Runtime dispatcher/scheduler/economic behaviour: **not re-probed**.

## Remediation verification (2026-12-31)

All commands were run narrowly with a 180-second timeout. No full suite, directory sweep, whole-repo
type check, build, benchmark, or golden regeneration was run.

### Regression and targeted test runs

| Command | Result |
|---|---|
| `bun test tests/unit/agent-readiness-v6-variety-selection-farmer.test.ts` | 15 pass, 0 fail |
| `bun test tests/unit/engine/crop-zones.test.ts` | 14 pass, 0 fail |
| `bun test tests/unit/engine/input-macro-stockout.test.ts` | 12 pass, 0 fail |
| `bun test tests/unit/engine/specialty-input-depth.test.ts` | 10 pass, 0 fail |
| `bun test tests/strict-policy-gates.test.ts` | 8 pass, 0 fail |
| `bun test tests/unit/agent-readiness-v6-seed-supply-refuge-farmer.test.ts` | 27 pass, 0 fail (SSR-02 updated to planted-refuge backing; SSR-14 updated to the SSH-01 rationing contract: substitute recovery recovers a share of the shortfall, so the order is `PARTIAL_FILL` and still names the substitute) |

### Boundary reads after remediation

| Call | Result |
|---|---|
| `validateToolArgs(get_variety_ranking, {crop_id:'corn', remainingGdd:900, frostRisk:0.2})` | `ok:true` (F-VS-01 fixed) |
| `validateToolArgs(get_variety_ranking, {crop_id:'corn', fieldStress:{compaction:0.3}})` | `ok:true` (VS-01) |
| `validateToolArgs(get_variety_ranking, {crop_id:'corn', destination:'ip_corn'})` | `ok:true` (VS-01) |
| `validateToolArgs(get_variety_ranking, {crop_id:'corn', bogus:1})` | `ok:false` (`additional properties`) |
| `validateToolArgs(get_soil_report, {field_id:'F1'})` | `ok:true` (F-VS-02) |

### Formatting and documentation checks

| Command | Result |
|---|---|
| `bunx biome check <13 touched files>` | 0 errors, warnings only (pre-existing shadowing warnings) |
| `lat check` | 302 pre-existing repo-wide errors; the two touched sections (`lat.md/tools.md`, `lat.md/enterprise-economics.md`) introduce no new errors |

### Evidence-class ledger (remediation)

| Class | Used for |
|---|---|
| `source-verified` | every source change and symbol trace in `findings-and-fixes.md#implementation-status` |
| `runtime-probed` | boundary-read table above and the targeted bun test runs |
| `committed-artifact` | not used as proof in this pass |
| `historical` | the pre-remediation findings table retained in `findings-and-fixes.md` |
