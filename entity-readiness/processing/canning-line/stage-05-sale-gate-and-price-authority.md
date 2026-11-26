# Stage 05 — Sale Gate And Price Authority (canning)

Entity: `canning` (Canning, 3,200,000¢ capital, 240 kg/day raw capacity, 0.9 yield, 365-day shelf life, 1,200¢/kg register, `preserved` grade, `produce` input; long-shelf-life, high-yield preservation line). Verdict for this stage: **Partially functional**.

**Audit posture.** Source-only; no runtime probe. Persona: AI agent running one 365-day `standard`-ruleset season, canonical `standard` opening (`engine/state/opening-scenarios.ts#CANONICAL_OPENING_ID`), fixed seed `3`, horizon 365 days, building and operating this one line. No `bun test`, full check chain, dispatcher probe or live provider. Runtime behavior is **not re-probed**; no runtime success is claimed.

**Evidence labels.** `source-verified` = read from current `src/farmbench`; `committed-artifact` = checked-in dated test/doc; `runtime-probed` = none in this audit; `historical` = prior reports/CHANGELOG (context only). Every claim below carries one label.

**Gate legend.** Exposed / Reachable / Executed / Effective / Observable-and-recoverable / Settled-and-durable / Repeatable-and-economical. A stage is fully functional only when all applicable gates pass.

## Evidence matrix

| Claim | Source symbol / artifact | Evidence class | Gate | Result |
|---|---|---|---|---|
| finishedGoodPriceCentsPerKg is the only register lookup (1,200¢/kg) | engine/value-added-processing.ts#finishedGoodPriceCentsPerKg (145-153) | source-verified | Effective | PASS |
| sell_product routes processed_* lots through sellFinishedGoodLot and ignores caller prices | tools/registry/markets.ts:627-657, 101-201; #FINISHED_GOOD_PRICE_ARGS (87-94) | source-verified | Effective | PASS |
| sell_direct checks spoiled, lineage and withdrawal before settling | tools/registry/market-channels.ts:336, 482-510, 698-741 | source-verified | Effective | PASS |
| sell_direct lien guard is passed product id, not lot id | tools/registry/market-channels.ts:338-348 vs markets.ts:130 | source-verified | Effective | FAIL (F2) |
| sell_direct final price is register base adjusted by channel premium/standing/certification | tools/registry/market-channels.ts:698-744; market-sale-paths.ts#settledLotPriceCents (130-215) | source-verified | Effective | PARTIAL (F7) |
| Specialty/elevator outlets check lineage but not the spoiled flag | tools/registry/markets-specialty.ts:895-913; engine/market-system.ts:1124-1136 | source-verified | Effective | PARTIAL (F8) |

## Stage focus

Both advertised outlets are engine-priced and caller-proof at the register boundary, but the `sell_direct` lien check keys on product rather than lot (F2), its final price carries channel modifiers (F7), and two secondary outlets omit the spoilage check (F8).

## Full trace (source-verified unless labelled)

1. **Registry / exposure** — `tools/registry.ts#TOOL_REGISTRY` (401-450) sorts domain entries and asserts unique names (453-462). `build_processing_line`/`process_value_added_batch`/`get_value_added_status` are registered once in `tools/registry/value-added-processing.ts` (18/40/65), `domain: field_work`, phases `M/A/E` / `*`; `providerVisibleTools` (541) and `exportToolSchemas` (607) publish them; no placeholder. [source-verified]
2. **Schema** — closed generated schemas from `tools/input-schema-fallbacks.json` (`build_processing_line`: kind/lineKind/lotId; `process_value_added_batch`: lineId/line_id/lotId/lot_id; `sell_direct`: crop/lot_id/quantity/qty; `sell_product`: product/lot_id/quantity) via `#fallbackArgKeysFor` (709-728) and `registry.ts#fallbackInputSchema` (256-269); caller-price aliases are filtered by `#REJECTED_PRICE_ARG_KEYS` (94-104). `runner/tool-validation.ts#validateToolArgs` (39) enforces at dispatch; `tools/registry-types.ts#normalizeToolArgKeys` mirrors snake aliases. [source-verified]
3. **Availability** — `tools/registry.ts#availableToolsForState` (519-538) filters by phase and state predicates. These tools declare no `prerequisite`, so the canonical opening reaches them in M/A/E and the `*` status read at any phase. `sell_product` is in `LIVESTOCK_ONLY_TOOLS` (506-516): it is advertised only when `engine/active-domains.ts#hasDomain(state,'livestock')` is true (F6). [source-verified]
4. **Dispatcher** — `runner/dispatcher.ts#invokeTool` (805-827) -> `#invokeToolCore` (888+) applies content-addressed idempotency (782-800), phase/interactive/budget/domain gates (973-1157), `validateToolArgs` (1191-1201), then `normalizeToolArgKeys` at invocation (1409). No dispatcher probe was run. [source-verified]
5. **Handler** — `tools/registry/value-added-processing.ts` (26-36/48-61/74-94) validates `isProcessingLineId` or forwards lineId/lotId; no caller price, capacity or yield argument reaches the engine. [source-verified]
6. **Engine mutation** — `engine/value-added-processing.ts#buildProcessingLine` (340-408) posts capital and appends a NAV structure; `#processValueAddedBatch` (411-600) gates product/withdrawal/capacity/cash/provenance, consumes the raw lot via `engine/storage-logistics.ts#consumeInventoryQuantity` (481-512), and mints `VAL-LOT-line-Y-D-n` / `VAL-BATCH-n` with integer kg at 0.9 yield; `#finishedGoodPriceCentsPerKg` (145-153) and `#finishedGoodSaleGate` (260-294) own price/lineage. [source-verified]
7. **Scheduler / Night** — `engine/labor-system.ts#runNightDomainPasses` (627-658) calls `advanceProcessingNight` at 640 on both hired and owner-only farms (705-724); spoilage ages lots once. `engine/tick.ts#runTick` (80-106) advances phase, runs systems and asserts invariants. [source-verified]
8. **Observation / alert** — `tools/registry/value-added-processing.ts#get_value_added_status` (65-96) publishes lines, batches and register-derived sale prices; `engine/observe-alerts.ts#valueAddedAlerts` (1349) and `#valueAddedObservation` (1365) have live callers at `observe-views.ts:2818` and `observe.ts:2502`; `noticeEnablingTool` maps `value_added:` to `get_value_added_status` (2100). Status omits the published profile (F4). [source-verified]
9. **Ledger / NAV / invariants** — `engine/ledger.ts#postLedgerEntry` (141) / `#accountBalanceCents` (203); `engine/scoring.ts#structureNavBasisCents` (273) prices the line once at full resale and `computeNav` sums inventory lots (537-540) and structures (550-552); `engine/state/invariants.ts#assertStateInvariants` calls `assertValueAddedState` (`invariants-extra.ts#assertValueAddedState` 798-832) enforcing `MAX_PROCESSING_LINES = 6` and `MAX_PROCESSING_BATCHES = 24`. Spoilage is a lot-value haircut with no ledger entry (F5). [source-verified]
10. **Evidence boundary** — no `runtime-probed` claim: no dispatcher probe, no `bun test`, no 365-day run, no live provider. `README.md`/`CHANGELOG.md`/`lat.md` and `tests/unit/engine/value-added-processing.test.ts` are `committed-artifact`/`historical` context only. [source-verified]

## Finding links

F2, F7, F8

## Stage conclusion

Both advertised outlets are engine-priced and caller-proof at the register boundary, but the `sell_direct` lien check keys on product rather than lot (F2), its final price carries channel modifiers (F7), and two secondary outlets omit the spoilage check (F8).
