# Stage 03 — Batch Processing And Lot Minting (canning)

Entity: `canning` (Canning, 3,200,000¢ capital, 240 kg/day raw capacity, 0.9 yield, 365-day shelf life, 1,200¢/kg register, `preserved` grade, `produce` input; long-shelf-life, high-yield preservation line). Verdict for this stage: **Partially functional**.

**Audit posture.** Source-only; no runtime probe. Persona: AI agent running one 365-day `standard`-ruleset season, canonical `standard` opening (`engine/state/opening-scenarios.ts#CANONICAL_OPENING_ID`), fixed seed `3`, horizon 365 days, building and operating this one line. No `bun test`, full check chain, dispatcher probe or live provider. Runtime behavior is **not re-probed**; no runtime success is claimed.

**Evidence labels.** `source-verified` = read from current `src/farmbench`; `committed-artifact` = checked-in dated test/doc; `runtime-probed` = none in this audit; `historical` = prior reports/CHANGELOG (context only). Every claim below carries one label.

**Gate legend.** Exposed / Reachable / Executed / Effective / Observable-and-recoverable / Settled-and-durable / Repeatable-and-economical. A stage is fully functional only when all applicable gates pass.

## Evidence matrix

| Claim | Source symbol / artifact | Evidence class | Gate | Result |
|---|---|---|---|---|
| Batch draws a real inventory lot and consumes it pro-rata | engine/value-added-processing.ts#processValueAddedBatch (421-425, 474-500); storage-logistics.ts#consumeInventoryQuantity (481-512) | source-verified | Executed | PASS |
| Applies 0.9 yield and mints integer-kg VAL-LOT/VAL-BATCH ids | engine/value-added-processing.ts:481, 501-503 | source-verified | Effective | PASS |
| Caller cannot set quantity or price (engine signature has only lineId/lotId/clock) | engine/value-added-processing.ts#processValueAddedBatch (411-416); tools/registry/value-added-processing.ts:48-61 | source-verified | Effective | PASS |
| Daily capacity counter uses raw kg and resets per day key | engine/value-added-processing.ts:445-461, 570-579 | source-verified | Repeatable | PASS |
| No duplicate-batch guard: reprocessing the same raw lot mints another batch | engine/value-added-processing.ts:462-465, 501-518 | source-verified | Observable | FAIL (F3) |
| Withdrawal probe ignores the source herd id and over-blocks a clean herd | engine/value-added-processing.ts:436-440; food-safety.ts#matchingWithdrawalActive (70-86) | source-verified | Effective | PARTIAL (F9) |

## Stage focus

A conforming raw `produce` lot is consumed and a 216 kg/day finished lot is minted at the engine yield with caller-proof quantity. Duplicate batches are not refused (F3) and the withdrawal check is over-broad (F9).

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

F3, F9

## Stage conclusion

A conforming raw `produce` lot is consumed and a 216 kg/day finished lot is minted at the engine yield with caller-proof quantity. Duplicate batches are not refused (F3) and the withdrawal check is over-broad (F9).
