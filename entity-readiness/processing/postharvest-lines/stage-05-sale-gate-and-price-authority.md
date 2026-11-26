# Stage 05 — Sale Gate And Price Authority (postharvest lines)

Entity: `wash_pack` / `hydro_cooler` / `forced_air_cooler` / `grader_sizer` (capitals 1,200,000 / 900,000 / 700,000 / 500,000¢; capacities 4,000 / 6,000 / 5,000 / 8,000 kg/day; trim loss 3% / 1% / 1% / 4%; value premium 18% / 12% / 10% / 22%; grade `A`). `MAX_POSTHARVEST_LINES = 8`, `POSTHARVEST_PROCESSING_WINDOW_DAYS = 7`. Verdict for this stage: **Not functional**.

**Audit posture.** Source-only; no runtime probe. Persona: AI agent running one 365-day `standard`-ruleset season, canonical `standard` opening (`engine/state/opening-scenarios.ts#CANONICAL_OPENING_ID`), fixed seed `3`, horizon 365 days, building and operating postharvest lines. No `bun test`, full check chain, dispatcher probe or live provider. Runtime behavior is **not re-probed**; no runtime success is claimed.

**Evidence labels.** `source-verified` = read from current `src/farmbench`; `committed-artifact` = checked-in dated test/doc; `runtime-probed` = none in this audit; `historical` = prior reports/CHANGELOG (context only). Every claim below carries one label.

**Gate legend.** Exposed / Reachable / Executed / Effective / Observable-and-recoverable / Settled-and-durable / Repeatable-and-economical. A stage is fully functional only when all applicable gates pass.

## Evidence matrix

| Claim | Source symbol / artifact | Evidence class | Gate | Result |
|---|---|---|---|---|
| finishedGoodPriceCentsPerKg returns undefined unless productId starts with processed_ | engine/value-added-processing.ts#finishedGoodPriceCentsPerKg (145-153) | source-verified | Effective | FAIL (F4) |
| finishedGoodSaleGate returns null for graded lots whose productId is the raw crop | engine/value-added-processing.ts#finishedGoodSaleGate (260-294) | source-verified | Effective | FAIL (F4) |
| Graded lots sell as ordinary crop lots through settledLotPriceCents grade A, not a finished-good register | engine/market-sale-paths.ts#settledLotPriceCents (130-215); market-channels.ts:698-741 | source-verified | Effective | FAIL (F4) |
| sell_direct lien guard keys on crop product id, not lot id | tools/registry/market-channels.ts:338-348 | source-verified | Effective | FAIL (F6) |
| valuePremiumPct is booked into lot value at processing, not settled at sale | engine/postharvest.ts:358-368 | source-verified | Effective | PARTIAL |

## Stage focus

The advertised finished-good price and sale gate cannot govern these lots because they retain raw product ids; the premium is capitalized at processing and sale uses the ordinary crop path (F4).

## Full trace (source-verified unless labelled)

1. **Registry / exposure** — `tools/registry.ts#TOOL_REGISTRY` (401-450) sorts entries and asserts unique names (453-462). `build_postharvest_line`/`process_harvest_lot`/`get_postharvest_status` are registered once in `tools/registry/crop-animal-expansion.ts` (67/97/128), `domain: field_work`, phases `M/A/E` / `*`; `providerVisibleTools` (541) and `exportToolSchemas` (607) publish them, no placeholder. [source-verified]
2. **Schema** — closed generated schemas from `tools/input-schema-fallbacks.json` (`build_postharvest_line`: kind/lineKind; `process_harvest_lot`: lineId/lotId; `get_postharvest_status`: action) via `#fallbackArgKeysFor` (709-728); caller-price aliases are filtered by `#REJECTED_PRICE_ARG_KEYS` (94-104). `runner/tool-validation.ts#validateToolArgs` (39) and `tools/registry-types.ts#normalizeToolArgKeys` apply at dispatch. [source-verified]
3. **Availability** — `tools/registry.ts#availableToolsForState` (519-538) filters by phase; no `prerequisite` is declared, so the canonical opening reaches these tools in M/A/E and `*` at any phase. No hidden state gates the build beyond cash and the eight-line cap. [source-verified]
4. **Dispatcher** — `runner/dispatcher.ts#invokeTool` (805-827) -> `#invokeToolCore` (888+) applies idempotency (782-800), phase/budget/domain gates (973-1157), schema validation (1191-1201) and normalization at invocation (1409). No dispatcher probe was run. [source-verified]
5. **Handler** — `tools/registry/crop-animal-expansion.ts` (73-91/103-122/134-143) validates `isPostharvestLineId` and forwards lot/line ids; no caller sets yield, premium, capacity or price. [source-verified]
6. **Engine mutation** — `engine/postharvest.ts#buildPostharvestLine` (227-298) posts capital and appends a NAV structure under the distinct `MAX_POSTHARVEST_LINES = 8` cap (95); `#processHarvestLot` (301-430) applies trim loss, grade `A`, `valuePremiumPct` and a rolling `POSTHARVEST_PROCESSING_WINDOW_DAYS = 7` processed-mass ledger, and mints `${lot.id}-GRADED`. The graded lot keeps its raw `productId`, so `processed_*` price/gate helpers cannot see it. [source-verified]
7. **Scheduler / Night** — `engine/labor-system.ts#runNightDomainPasses` (627-658) calls `advanceProcessingNight` at 640, but that helper only touches `extendedSystems.valueAdded.batches`; there is no night pass for postharvest graded lots. `engine/tick.ts#runTick` (80-106) asserts invariants every tick, which is where the 3-key day-cap and duplicate-lot-id defects surface (F1, F2). [source-verified]
8. **Observation / alert** — `tools/registry/crop-animal-expansion.ts#get_postharvest_status` (126-144) publishes installed lines, processed kg and the full `POSTHARVEST_LINES` profile table; `engine/observe-views.ts#postharvestView` (3283-3293) exposes `lineCount` and `processedKgToday` and is wired at `observe.ts:2506`; no spoilage/age alert exists for graded lots. [source-verified]
9. **Ledger / NAV / invariants** — `engine/ledger.ts#postLedgerEntry` (141); `engine/scoring.ts#structureNavBasisCents` (273) and inventory sum (537-552) price the structure and graded lot once; `engine/state/invariants-extra.ts:126-149` enforces the eight-line cap but rejects more than **three** processed-day keys while the engine retains **seven**, and `invariants.ts:1014-1017` rejects duplicate lot ids (F1, F2). [source-verified]
10. **Evidence boundary** — no `runtime-probed` claim: no dispatcher probe, no `bun test`, no 365-day run, no live provider. `README.md`/`CHANGELOG.md`/`lat.md` are `committed-artifact`/`historical` context only. [source-verified]

## Finding links

F4, F6

## Stage conclusion

The advertised finished-good price and sale gate cannot govern these lots because they retain raw product ids; the premium is capitalized at processing and sale uses the ordinary crop path (F4).
