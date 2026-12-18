# Verification record — canning processing line

## Method

- **Source-first static audit only.** Read the prompt, the non-test `lat.md/*.md` design docs named in §1 (notably `crop-operations.md`, `marketing-channels.md`, `events-markets.md`, `machinery-labor.md`, `finance-night.md`, `scoring.md`, `tool-catalog.md`, `tool-domains.md`, `tool-plumbing.md`, `tools.md`, `invariants.md`, `state-model.md`), plus root `README.md` and `CHANGELOG.md`. `lat.md/tests/**`, `lat.md/.cache/**`, `plans/` and `deferred/` were not used to establish current status.
- Traced `TOOL_REGISTRY` → `providerVisibleTools`/`exportToolSchemas` → `availableToolsForState` → `validateToolArgs`/`normalizeToolArgKeys` → handler → engine mutation → scheduler/Night → observation → ledger/scoring → invariants, and grepped every named helper for live callers.
- The prior report in this folder was read as a **historical** lead only; its IDs survive as F-01/F-03/F-04 where current source still supports them.
- **No `bun test`, no test harness, no full check chain, no live model provider, and no fixed-seed dispatcher probe** were run. Operator authorization for a dispatcher probe was not given, so runtime behavior was **not re-probed**.
- Evidence frame recorded (not executed): seed `1`, ruleset `standard`, opening scenario `standard`, horizon 365 days / 1,460 ticks.

## Evidence labels used

| Label | Applied to |
|---|---|
| **source-verified** | Every current statement in the stage documents and findings: read from current source/docs on this date |
| **historical** | Prior-audit caveats and the "Resolved since prior audit" list; not used to establish current status |
| **committed-artifact** | No artifact was treated as proof of today's runtime behavior |
| **runtime-probed** | Nothing in this report; no dispatcher run was performed |

## Source files inspected (exact symbols)

| File | Symbols / lines |
|---|---|
| `src/farmbench/engine/value-added-processing.ts` | `PROCESSING_LINES.canning :83-105`; `finishedGoodPriceCentsPerKg :206-214`; `MAX_PROCESSING_LINES :288`; `MAX_PROCESSING_BATCHES :291`; `SHELF_LIFE_SPOILAGE_SHARE :294`; `VALUE_ADDED_LABOUR_CENTS_PER_MINUTE :398`; `gradedLotSaleGate :481-512`; `finishedGoodSaleGate :625-666`; `ValueAddedState :668-678`; `buildProcessingLine :739-813`; `decommissionProcessingLine :836-883`; `processValueAddedBatch :887-1190`; `advanceProcessingNight :1196-1305`; `recordNightNotice :348-389`; `disposeExpiredFinishedGood :1308-1382` |
| `src/farmbench/tools/registry/value-added-processing.ts` | `build_processing_line :85-107`; `process_value_added_batch :108-176`; `get_value_added_status :177-305`; `dispose_expired_finished_good :306-324` |
| `src/farmbench/tools/registry/market-channels.ts` | `sell_direct :463+`; `finishedPrice :515`; named-lot resolution `:592-620`; finished-good gate `:876-894`; ignored args `:924-932`; price/settlement `:1149-1244`; lien helper `:58`, `:766-820` |
| `src/farmbench/tools/registry/markets.ts` | `FINISHED_GOOD_PRICE_ARGS :140`; `sellFinishedGoodLot :154-288`; `sell_product :909-1040`; finished-good branch `:927-960` |
| `src/farmbench/tools/registry/structures.ts` | `structureInUse :51-166` (phantom hint `:82`); `sell_structure :189+` handler `:218-230` |
| `src/farmbench/engine/postharvest.ts` | `POSTHARVEST_LINES :46-102`; `postharvestProduceGrade :107-126`; `POSTHARVEST_PROCESSING_WINDOW_DAYS :184`; `processHarvestLot :500-732`; `advancePostharvestNight :739+` |
| `src/farmbench/engine/crop-quality.ts` | `publishedTestWeightBandForCrop :2669-2684`; `harvestGradeForCrop :2738-2745` |
| `src/farmbench/engine/crop-completion-harvest.ts` | harvest lot mint `:1407-1452` (state-derived grade `:1446+`) |
| `src/farmbench/engine/harvest.ts` | `harvestToInventory :808-927` (product id/unit/value `:905-920`) |
| `src/farmbench/engine/labor-system.ts` | `runNightDomainPasses :519-536` (processing `:533`, post-harvest `:535`); `createLaborSystem :568`, `:1174` |
| `src/farmbench/engine/tick.ts` | `CANONICAL_SYSTEM_ORDER :26-43`; `runTick :83-119`; invariant cadence `:109-118` |
| `src/farmbench/engine/state/invariants.ts` | `#assertStateInvariants` value-added call `:158`; `#assertUniqueIds :1356-1377` |
| `src/farmbench/engine/state/invariants-extra.ts` | `#assertValueAddedState :958-1009` |
| `src/farmbench/engine/scoring.ts` | `computeNav` inventory/structure sums `:771-803`; buckets `:892-1004`; liquidation haircuts `:1055-1089` |
| `src/farmbench/engine/observe-alerts.ts` | `VALUE_ADDED_PENDING_EXPIRY_DAYS :2226`; `valueAddedAlerts :2229-2301`; `valueAddedObservation :2304-2400` |
| `src/farmbench/engine/observe-views.ts` / `observe-views-slices.ts` | finished price projection `:1280` / enabling tool `:275` |
| `src/farmbench/engine/profit-opportunities.ts` / `lifecycle-chains.ts` | lever `:41`; value-added duty `:369-405` |
| `src/farmbench/tools/registry.ts` | assembly `:163`; `TOOL_BY_NAME :908-917`; `isAgentAdmitted :962-964`; `providerVisibleTools :968-970`; `TOOLS_BY_PHASE :983-999`; `availableToolsForState :1054-1088`; `exportToolSchemas :1157-1203` |
| `src/farmbench/tools/input-schema-fallbacks.ts` | `REJECTED_PRICE_ARG_KEYS :752-762`; `VALUE_ADDED_HANDLER_ARG_KEYS :238-242`; `COMMON_TOOL_ARG_KEYS :1199+`; `fallbackArgKeysFor :1401-1420`; `handlerArgSurfaceFor :680-698` |
| `src/farmbench/runner/tool-validation.ts` | `ECHOED_SOURCE_ARG_KEYS :112-116`; `unsupportedToolArgs :134-160`; `ignoredArgPolicyReport :191-223` |
| `src/farmbench/engine/clock.ts` / `src/farmbench/engine/scenario.ts` | opening clock `:77`; `STARTING_CASH_CENTS :82` |
| `src/farmbench/catalog/data/crops/potato.json` | yield 550 cwt/ac, base price 1,200¢/cwt |

## Findings summary (source-verified)

- 2 High: F-01 static finished grade; F-02 phantom decommission recovery hint with dead helper.
- 3 Medium: F-03 no batch idempotency; F-04 no `sell_product` lot selector; F-05 365-day spoilage unreachable in one horizon.
- 2 Low: F-06 ambiguous `UNKNOWN_ID` and raw-input description drift; F-07 inconsistent expired-good recovery hint.
- 0 Critical: no core-loop blocker, state corruption, harness crash or money mint was found on a live path.
- Overall verdict: **Partially functional**. Technical support and economic arithmetic are reported separately; entity profitability is **not established** without a runtime run.

## Limits and non-claims

- No fixed-seed 365-day run, dispatcher probe, golden/reference artifact or model call was executed; nothing in this report is **runtime-probed**.
- Source arithmetic proves the within-horizon spoilage impossibility (stage 4) and gives unit economics (stage 9), but cannot prove a dispatcher path succeeds.
- Latent duplicate-structure-id behavior in `decommissionProcessingLine` is reported as part of F-02 because the helper has no live caller; it is not claimed to be reachable by an agent today.
- All proposed fixes are recommendations only; no source, test, catalog, config or `lat.md/` file was modified during this audit.
