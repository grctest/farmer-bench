# Verification record: cheese processing line

## What was checked and how

- **Method:** source-first static audit. No `bun test`, no full check chain, no CI check, no live model provider, no dispatcher probe. The prompt's optional fixed-seed public-dispatcher probe was **not authorized**, so runtime behavior was **not re-probed**.
- **Evidence frame (recorded, not executed):** seed `1`, ruleset `standard`, opening scenario `standard` (`state/opening-scenarios.ts#CANONICAL_OPENING_ID = 'standard'`), horizon 365 days / 1,460 ticks (`core/calendar.ts`).
- **Labels:** **source-verified** for all current statements below; **historical** only where the prior report is cited; no **runtime-probed** or **committed-artifact** claim is used to establish current behavior.

## Source files inspected (current)

| File | Symbols / lines |
|---|---|
| `src/farmbench/engine/value-added-processing.ts` | `PROCESSING_LINES` `:56-196` (cheese `:57-69`), `finishedGoodPriceCentsPerKg` `:206-214`, `MAX_PROCESSING_LINES` `:288`, `MAX_PROCESSING_BATCHES` `:291`, `SHELF_LIFE_SPOILAGE_SHARE` `:294`, `VALUE_ADDED_LABOUR_CENTS_PER_MINUTE` `:398`, `finishedGoodSaleGate` `:625-666`, `ProcessingBatchState` `:577-596`, `buildProcessingLine` `:739-813`, `decommissionProcessingLine` `:836-883`, `processValueAddedBatch` `:887-1190`, `advanceProcessingNight` `:1196-1305`, `disposeExpiredFinishedGood` `:1308-1382` |
| `src/farmbench/tools/registry/value-added-processing.ts` | `valueAddedToolEntries` `:85-326` (`build_processing_line` `:86-107`, `process_value_added_batch` `:108-176`, `get_value_added_status` `:177-305`, `dispose_expired_finished_good` `:306-325`) |
| `src/farmbench/tools/registry/markets.ts` | `sellFinishedGoodLot` `:154-288` (lot pick `:188-191`, gate `:239`, lien `:208`, price `:169`), `sell_product` `:911-...` |
| `src/farmbench/tools/registry/market-channels.ts` | `sell_direct` lot selector `:592-620`, gate `:876-894`, lien `:766/818/1010`, price `:1152`, ignored args `:924-931`, `finishedGoodSaleGrade` `:148-161` |
| `src/farmbench/tools/registry/markets-specialty.ts` | gate `:962-979` |
| `src/farmbench/engine/market-system.ts` | gate `:1612` |
| `src/farmbench/engine/community.ts` | gate `:429` |
| `src/farmbench/engine/postharvest.ts` | `POSTHARVEST_LINES` `:46-102`, `postharvestProduceGrade` `:107-126`, `POSTHARVEST_PROCESSING_WINDOW_DAYS` `:184`, `processHarvestLot` `:500-732` |
| `src/farmbench/engine/crop-quality.ts` | `harvestGradeForCrop` `:2738-2752`, `publishedTestWeightBandForCrop` `:2669` |
| `src/farmbench/engine/labor-system.ts` | `runNightDomainPasses` `:519-...`, `advanceProcessingNight` call `:533` |
| `src/farmbench/engine/tick.ts` | `CANONICAL_SYSTEM_ORDER` `:26-43`, `runTick` `:83-120` |
| `src/farmbench/engine/state/invariants-extra.ts` | `assertValueAddedState` `:958-1009` |
| `src/farmbench/engine/state/invariants.ts` | unique structure ids `:1370-1373`, inventory ids `:1374-1377` |
| `src/farmbench/engine/observe-alerts.ts` | `VALUE_ADDED_PENDING_EXPIRY_DAYS` `:2226`, `valueAddedAlerts` `:2229-2301`, `valueAddedObservation` `:2304-...` |
| `src/farmbench/engine/scoring.ts` | `collectRawSums` `:765-803` (inventory `lot.valueCents`, structures) |
| `src/farmbench/tools/registry/structures.ts` | `structureInUse` `:73-84` (phantom `decommission_processing_line` hint) |
| `src/farmbench/tools/registry.ts` | `TOOL_BY_NAME` duplicate guard `:908-912`, `providerVisibleTools` `:968`, `availableToolsForState` `:1054-1088`, `LIVESTOCK_ONLY_TOOLS` `:1041-1051` |
| `src/farmbench/core/ids.ts` | `nextSequenceAfter` `:363-379` |
| `src/farmbench/engine/storage-logistics.ts` | `consumeInventoryQuantity` `:873-917` |
| `src/farmbench/engine/food-safety.ts` | `traceabilityComplete` `:432-454` |
| `src/farmbench/tools/livestock/registry-livestock.ts` | milk `collect` kg lot `:1589-1604`, `:1925-1930`, `:1985-1992`, value `:1772-1783` |
| `src/farmbench/catalog/data/products/livestock.json` | milk 42¢/lb `:67-72` |
| `src/farmbench/tools/input-schema-fallbacks.ts` | `VALUE_ADDED_HANDLER_ARG_KEYS` `:237-242`, `AUDITED_TOOL_ARG_KEYS` `:363` |

## Findings by severity

- Critical: 0
- High: 1 (F-01 phantom decommission / unreachable structure exit)
- Medium: 4 (F-02 static grade, F-03 no batch idempotency key, F-04 no `sell_product` lot selector, F-05 source-derived negative margin)
- Low: 1 (F-06 ambiguous `UNKNOWN_ID`)

## Resolved since prior audit

See `findings-and-fixes.md#Resolved since prior audit`. In short: CF1–CF5, PH-02/PH-04, the pending-expiry alert constant, and CL-01/CL-02 are confirmed current-source-resolved and are not re-reported as open. CL-04/CL-05/CL-06 remain open as F-02/F-03/F-04.

## Limits

- No 365-day run proves repeatability, terminal NAV or entity profitability; stage 9 is **Not verifiable** by runtime and its arithmetic is explicitly **source-derived**.
- Sale outlet success and dispatcher admission were verified from registry code, schema names and handler symbols, not by dispatched calls.
- The phantom-tool finding is established by a repository-wide source search (no registered tool, alias or caller for `decommission_processing_line`), not by a runtime `UNKNOWN_TOOL` observation.
