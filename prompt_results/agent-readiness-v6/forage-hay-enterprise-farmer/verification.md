# Verification

This audit is source-only. Per operator instruction no tests, no fixed-seed dispatcher probe and no live provider were run. Every claim can be re-checked by reading the cited current source. `lat.md` statements and checked-in catalog/reference artifacts are `committed-artifact` documentation, not proof of runtime behavior. The prior folder `prompt_results/agent-readiness-v6/forage-hay-enterprise-farmer/` did not exist at audit start; earlier forage reports elsewhere were not used as evidence.

## Persona / evidence header to reproduce

- seed `'1'`, ruleset `realism_v1` (`src/farmbench/engine/run-config.ts#resolveRunConfig:202-233`), opening `standard` (canonical opening), horizon 365 days / 1,460 ticks, difficulty `standard`, observability `full`, perturbation `baseline`.
- No dispatcher run: **runtime behavior was not re-probed**. There are no `runtime-probed` claims in this report.

## Claim → exact source map

| Claim | File:symbol:lines | Class |
|---|---|---|
| Single `manage_forage` entry, order 24.85, field_work/M/A/E, actions `schedule|test|budget|status`, operations `mow_forage/rake_forage/bale_forage` | `src/farmbench/tools/registry-work-order-forage.ts#forageToolEntries:35-369` (`FORAGE_OPERATIONS:32`, switch `:52-365`) | source-verified |
| Single `sell_forage` entry, order 51.9, markets/M/A/E, product hay/silage, kg quantity | `src/farmbench/tools/registry/markets.ts#marketsToolEntries:697-908` (`:700-704,708-731`) | source-verified |
| Uniqueness enforced; provider visibility; no forage prerequisite | `src/farmbench/tools/registry.ts#TOOL_BY_NAME:908-917`, `#isAgentAdmitted:962-964`, `#providerVisibleTools:968-970`, `#availableToolsForState:1053-1088` | source-verified |
| Provider schema drops functional args | `src/farmbench/tools/registry.ts#argWords:281-287`, `#mutationToolArgKeys:391-413`, `#fallbackInputSchema:434-465`, `#exportToolSchemas:1157-1217`; `src/farmbench/providers/prompt.ts#providerToolsForSession:1070-1088` | source-verified (static) |
| Recorded keys that should be exposed | `src/farmbench/tools/input-schema-fallbacks.ts` raw key table `tools.manage_forage`, `tools.sell_forage`; `TOOL_ARG_KEYS_BY_NAME:297-325` | source-verified |
| Dispatch accepts aliases; caller-price/attestation echoed | `src/farmbench/tools/registry-types.ts#TOOL_ARG_ALIASES:270-347`, `#normalizeToolArgKeys:354-402`; `runner/dispatcher.ts#invokeTool:944-966` → `#invokeToolCore:1084+` (`:1361-1381`); `tool-validation.ts#CALLER_ATTESTATION_ARG_KEYS:77-105` | source-verified |
| `FORAGE_CROPS` = alfalfa + cover_mix only | `src/farmbench/engine/forage.ts#FORAGE_CROPS:73-96`, `#isForageCropId:102-104` | source-verified |
| Mow → windrow; rake +2 quality; cut-once/year | `src/farmbench/engine/forage.ts#beginForageCut:470-560`, `#applyForageWorkOrderCompletion:1310-1413`, `#forageFieldCutThisYear:345-361` | source-verified |
| Cure/rain/quality math shared by forecast and Night | `src/farmbench/engine/forage.ts#cureWindrowDay:571-597`, `#advanceCuring:600-605`, `#projectForageWindrows:637-690`, `#advanceForageNight:786-791` | source-verified |
| `advanceForageNight` live caller, once/night, both paths | `src/farmbench/engine/labor-system.ts#runNightDomainPasses:520-559` (`:536`), called at `:628` and `:1174` | source-verified |
| Bale gates, capacity, ids, provenance+hay lot, storage cost | `src/farmbench/engine/forage.ts#baleForage:1001-1242` (`:1015-1117,1134-1141,1169-1219,1185-1192`) | source-verified |
| Dead silage branch | `src/farmbench/engine/forage.ts#baleForage:1140-1141` vs `#FORAGE_CROPS:73-96`; alternative `src/farmbench/tools/registry/field-work.ts:1605-1658` | source-verified |
| Failed-bale notice, requeue, cost reversal | `src/farmbench/engine/forage.ts#forageBaleBlockedNotice:1256-1281`, `#applyForageWorkOrderCompletion:1378-1411`; `src/farmbench/engine/scheduler/index.ts:2624-2643` | source-verified |
| Test cost 4,500, resultDay ordinal+3, seeded RFV resolution, no mail path | `src/farmbench/engine/forage.ts#testForageLot:1416-1469` (`:1442-1443`), `#advanceForageNight:907-938`, `#FORAGE_TEST_COST_CENTS:197`; `src/farmbench/engine/forage-constants.ts#FORAGE_TEST_TURNAROUND_DAYS:4` | source-verified |
| RFV published to inventory, read by sale | `src/farmbench/engine/forage.ts:920-938`; `src/farmbench/tools/registry/markets.ts:802` | source-verified |
| Budget head-days, winter ration authority, emergency purchase once/year | `src/farmbench/engine/forage.ts#setForageBudget:1472-1527`, `#forageBudgetClosure:1610-1679`, `#applyForageBudgetClosure:692-770`; `src/farmbench/engine/livestock-nutrition.ts#dailyWinterStoredForageRationKgPerHead:46-60` | source-verified |
| Home herd consumes stored hay | `src/farmbench/engine/livestock-tick.ts:1357-1384`; `src/farmbench/engine/livestock-nutrition.ts#topUpWinterReserve:1046+` | source-verified |
| F23-01 fixed (provenance crop wins, conflicting caller echoed) | `src/farmbench/tools/registry/markets.ts:841-853,896-903`; `src/farmbench/engine/forage.ts:1218-1219` | source-verified |
| Sale gates, catalog/RFV/certification pricing, caller-price rejection | `src/farmbench/tools/registry/markets.ts:708-905`; `src/farmbench/engine/market-sale-paths.ts#settledLotPriceCents:476-590`; `src/farmbench/engine/lender.ts#lienSaleGuard:844-871` | source-verified |
| `sellSpotLot` inventory consumption, cash posting, forage sync | `src/farmbench/engine/markets.ts#sellSpotLot:932-1138` (`:1053-1128`) | source-verified |
| F23-A open (no spoilage ledger posting) | `src/farmbench/engine/forage.ts:820-822` vs `:852-874`; `src/farmbench/engine/storage-logistics.ts#consumeInventoryQuantity:873-917`; `src/farmbench/engine/crop-quality.ts:1396-1405` | source-verified |
| Forage observation & alerts | `src/farmbench/engine/observe.ts#v6ObservationViews.forage:571-595,711,4599`; `#advisoryFieldList:4224-4233`; `src/farmbench/engine/observe-alerts.ts#forageFeedSafetyAlerts:2629-2660`, `#VALUE_ADDED_PENDING_EXPIRY_DAYS:2226`; `src/farmbench/engine/observe-views.ts:5060,5091-5102` | source-verified |
| Forage invariant, hub call, gaps | `src/farmbench/engine/state/invariants-extra.ts#assertForageState:1652-1740`; `src/farmbench/engine/state/invariants.ts:77,197,243-273`; `src/farmbench/engine/state/types.ts#ExtendedSystemsState:209-322` (augmented `forage.ts:265-270`) | source-verified |
| Hay enters NAV once | `src/farmbench/engine/scoring.ts#collectRawSums:766-779`, `#assembleNav:886-1014`, `#computeDetailedNav:1922-1937`; `src/farmbench/engine/state/nav.ts#detailedNavSync:84-86` | source-verified |
| Hay/silage catalog prices 18/6 c/kg | `src/farmbench/catalog/data/products/feed.json:165-195` | committed-artifact |
| Seed-alfalfa 520 c/lb, 17.5 lb/ac | `src/farmbench/catalog/data/products/seed.json:214-227` | committed-artifact |
| `sell_forage_byproduct` lever ignores baled lots | `src/farmbench/engine/profit-opportunities.ts:651-664`; `src/farmbench/tools/registry/profit-levers.ts#get_profit_levers:17-82` | source-verified |
| Design intent (hay loop, shared turnaround, storage bands) | `lat.md/crops.md:187-193`, `lat.md/livestock-systems.md:231-235`, `lat.md/crop-operations.md:33,39`, `lat.md/tool-catalog.md:7,15,80-82` | committed-artifact |

## How to reproduce a specific finding without running tests

1. **F23-02/03/04 (schema):** read `registry.ts:391-413` and the two tool descriptions (`registry-work-order-forage.ts:43-44`, `markets.ts:704-705`); note which recorded keys contain description words. Compare with `input-schema-fallbacks.ts` raw `tools.manage_forage`/`tools.sell_forage` arrays. Confirm `additionalProperties:false` at `registry.ts:457` and provider consumption at `prompt.ts:1085`.
2. **F23-13/14/15/16 (invariant):** read `invariants-extra.ts:1652-1740` line by line; check for `Number.isFinite` presence/absence and year fields. Confirm the unconditional hub call at `invariants.ts:197` and that `assertSummaryInvariants:243-273` omits forage.
3. **F23-A:** compare `forage.ts:820-822` with `:852-874`; read `consumeInventoryQuantity` `storage-logistics.ts:873-917` to confirm it posts no ledger; confirm `crop-quality.ts:1396-1405` skips quantity for `nightlySpoilageOwned`.
4. **F23-09:** read `forage.ts:73-104` and `:1140-1141`; confirm `corn_silage` is not a key and `isForageCropId` uses `Object.hasOwn`. Read `field-work.ts:1605-1658` for the only silage-minting path.
5. **F23-01 (resolved):** read `markets.ts:841-853` and `:896-903`; confirm `storageQuality.cropId` is read first and a conflicting caller value is echoed.
6. **Night wiring:** read `labor-system.ts:520-559` and the two call sites `:628` and `:1174`; confirm exactly one `advanceForageNight` per night path.
7. **NAV:** read `scoring.ts:766-779` (inventory = sum of `inventory[].valueCents`) and `:886-1014` (haircut/total applied once); confirm `nav.ts#detailedNavSync` only delegates.

## What remains not verifiable from source alone

- Whether a fixed-seed 365-day season reaches terminal state without harness faults (no dispatcher probe by instruction).
- Whether a provider actually succeeds when it omits the missing schema args but guesses them from prose, or how a particular harness validates tool arguments against `inputSchema` (runtime/harness behavior).
- Actual seeded weather, rain-hit counts, RFV draws, combustion rolls and spoilage kg for seed 1 (requires dispatched state).
- Persona profitability: the per-cycle arithmetic in `stage-7-profit.md` is source-derived; full-season net (payroll, interest, taxes, repeated cycles, spoilage drag) was not computed from a run.
- Whether any UI/agent surface consumes `observation.forage.cureAdvice`, `infrastructure.derived.combustion`, or `forageBudgetClosure` (only producers were read).
- Whether committed reference artifacts still match today's source (they are dated evidence, not a current-behavior proof).
