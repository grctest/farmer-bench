# Verification — processing-and-auction-market farmer

## Method and limits

- **Source-first.** Findings were derived from current `src/farmbench` before consulting prior reports. The prompt's focused `lat.md/` sections plus the implementation maps (`tool-catalog.md`, `tool-plumbing.md`, root `lat.md/lat.md`) were read first; `plans/`, `deferred/` and `lat.md/tests/**`/`.cache/**` were not used.
- **No tests, no harness, no live model.** No `bun test`, no check chain, no dispatcher run and no LLM API call were executed, per operator instruction. A fixed-seed public-dispatcher probe was therefore **not performed**; runtime behavior is **not re-probed**. No claim of runtime success is made.
- **Evidence classes.** Every material claim in the stage docs is tagged **source-verified**. Prior `agent-sales-readiness-v2/42` and `/43` reports and any committed manifests are treated as **historical**/**committed-artifact** leads only.
- **Run context.** Ruleset `realism_v1`, livestock detail `individual`, 365-day / 4-phase / 1,460-tick horizon (`src/farmbench/engine/run-config.ts` lines 233-235, 139). Opening state: a farm with the `livestock` domain present. Seed: none used.

## Symbol-to-caller trace coverage

| Prompt-required symbol | Current owner | Live caller(s) verified | Status |
| --- | --- | --- | --- |
| `auctionFeeSchedule` | `livestock-processing.ts:541` | `registry-livestock-depth.ts:388`, `registry-livestock.ts:2816`, `registry/quotes.ts:605` | covered |
| `processorDeliverySlots` | `livestock-processing.ts:807` | `registry-livestock-depth.ts:114,720`, `registry/markets.ts:1587` | covered |
| `DEFAULT_PROCESSOR_DAILY_CAPACITY_HEAD` | `livestock-processing.ts:51` | `processorDailyCapacity` line 83 | covered |
| `AUCTION_BID_SPREAD_FRACTION` | `livestock-processing.ts:42` | `auctionSpreadFractionForState` line 475, `auctionBidsFromPrice` line 1186 | covered |
| `auctionSale` | `livestock-processing.ts:678` | `registry-livestock-depth.ts:424` | covered |
| `cullSettlementCents` | `livestock-processing.ts:590` | `auctionSale` line 748 | covered |
| `processorTransportSettlement` | `livestock-processing.ts:1120` | `registry-livestock-depth.ts:750`, `registry/markets.ts:1806` | covered |
| `livestockSaleGate` / `LIVESTOCK_SALE_GATE_CODES` | `livestock-sale-gate.ts:471` / `:74` | all seven live outlets (stage 4 matrix) | covered |
| `saleGateForHerd` | `livestock-cohorts.ts:1730` | `livestock-sale-gate.ts:648` | covered |
| `checkLivestockSaleAllowed` / `withdrawalTicksRemaining` | `livestock-health.ts:205` / `:176` | `livestock-movements.ts:272`, `livestock-cohorts.ts:1875`, w3-read-tools:429, gate:648 | covered |
| `arrivalStandstill` | `livestock-husbandry.ts:1378` | `livestock-sale-gate.ts:516`, `livestock-cohorts.ts` | covered |
| `certificateForHerd` | `livestock-movements.ts:439` | `livestock-sale-gate.ts:687` | covered |
| `orderStandstill` | `livestock-reportable.ts:197` | reportable-disease/movement paths feeding the gate's control-zone checks | covered |
| `marketsToolEntries` | `registry/markets.ts` | registry assembly | covered |
| `manageLivestockDepth` | `registry-livestock-depth.ts:189` | `manage_livestock` dispatch | covered |
| `sellLivestockProduct` | `registry-livestock-sales.ts` | `sell_product` entry | covered |
| `animalCareToolEntries` | `registry/animal-care.ts` | `cull_livestock:980`, `process_livestock:1156`, `husbandry_task:364` | covered |
| `createMarketSystem` / `settleDueProcessing` | `market-system.ts:433` / `:1124` | Night caller `market-system.ts:549-550` | covered |
| `weightClassAdvice` / `advanceMarketRhythmNight` | `market-rhythm.ts:294` / `:195` | `registry/market-rhythm.ts:249`; Night rhythm system | covered |
| `qualityAdjustedPriceCents` | `market-sale-paths.ts:397` | `sell_product` lot pricing | covered |
| `marketRhythmToolEntries` | `registry/market-rhythm.ts:50` | registry assembly | covered |
| `buildObservation` / `observe-views.ts` | `observe.ts`, `observe-views.ts` | `get_observation`, `get_herd_status` | covered |
| `postLedgerEntry` | `ledger.ts` | every sale/Night posting | covered |
| `scoreFarmRun` | `scoring.ts` | season attempt scoring | covered |
| `livestockNavValueCents` | `zone-observability.ts` | `scoring.ts:677` | covered |
| `assertStateInvariants` | `state/invariants.ts:175` | every dispatcher state check | covered |
| `availableToolsForState` / `providerVisibleTools` / `exportToolSchemas` / `validateToolArgs` / `normalizeToolArgKeys` / `invokeTool` | `registry.ts`, `runner/tool-validation.ts`, `runner/dispatcher.ts` | registry assembly + dispatch chain | covered |

## Universal checks performed

- **Exposed:** one registration per named tool; `TOOL_BY_NAME` throws on duplicates (`registry.ts:912`); no `placeholder`/`agentSafe` shadowing for any tool in the loop.
- **Schema parity:** `send_to_processing` fallback keys admit `head`/`headCount`/`herd_id`/`species`/`pickupDay`; `manage_markets` omits `herd_id` (PA-06); `get_processor_queue` reduces to `action` only (documented in stage 1; its optional `horizonDays` defaults to 7 and is ignored if supplied, so this is not a blocker).
- **Caller-trusted economics:** every monetary/grade/weight input on the processor, auction, cull and process paths is echoed in `ignoredArgs` and not read for settlement. Verified at `markets.ts:1726-1736`, `depth.ts:396-402,657-663`, `animal-care.ts:1041-1066,1210-1217`.
- **Unit/integer integrity:** `headCount` uses `Number.isSafeInteger` and positive checks on all outlets; price/settlement helpers validate safe integer cents; scheduled `quantity` is integer head.
- **Duplicate ids:** scheduled ids are length-derived (PA-04); movement ids use a persisted high-water mark (`livestock-movements.ts`); apiary colony ids use `apiaryColonyHighWater` (`apiary-gates.ts#allocateColonyId`).
- **Rejection non-destructiveness:** all outlet refusals return before head removal/ledger except the gate-fine loss (PA-05).
- **Persistence:** capacity usage, slot ledger, scheduled items, movements and ledger postings survive a tick; cross-year processor dues use absolute ordinals.
- **Horizon / year boundary:** `processorPickupFromSale` uses modulo normalization; the two tool handlers use a single subtraction (PA-03). Night `settleDueProcessing` handles both same-year and cross-year dues.

## Documentation cross-checks

- The prompt points to `lat.md/validity-evidence.md#Coverage and methodology` → **Agent-readiness v4 remediation sweep**. The current `validity-evidence.md` contains `## Coverage and methodology` (line 57) and its sub-sections but **no** "Agent-readiness v4 remediation sweep" subsection. It was treated as a historical lead; no finding depends on it.
- Current `lat.md/tool-catalog.md`, `tool-plumbing.md`, `livestock-systems.md`, `livestock.md`, `compliance-trade.md`, `events-markets.md`, `enterprise-economics.md`, `finance.md`, `finance-night.md`, `scoring.md` and `validity-evidence.md` were read as the implementation map; every source symbol cited in this report resolves at the stated owner.
- The prompt's post-remediation notes were checked: both processor handlers call the capacity helpers (resolved), `settleDueProcessing` is called at `market-system.ts:551` (resolved, exact line 550 in current source), and PA-01 is not reproducible (resolved). None is re-reported as open. The still-open items are confirmed at their current symbol owners and reported as PA-02/PA-03/PA-04/PA-05/PA-07.

## Scope guardrails honored

No audit of breeding, feeding, health programmes, finished-goods curing/cheese lines, the farmer's home life or succession planning. Livestock health/welfare/gates were examined only where an outlet decision invokes them. No source, test, catalog, config or `lat.md/` file was modified. No report file was written outside `prompt_results/agent-readiness-v6/processing-auction-market-farmer/`.
