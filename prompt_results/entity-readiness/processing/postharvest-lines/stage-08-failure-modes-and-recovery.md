# Stage 08 — Failure modes and recovery — postharvest lines

**Stage verdict:** Partially functional (source-verified)

Insufficient funds, capacity, unit and flower-only guards reproduce and are non-destructive; a repeat pass over a live lot is not rejected (PH-03).

## Evidence matrix

| Claim | Source symbol | Evidence class | Result |
|---|---|---|---|
| Insufficient funds | `engine/postharvest.ts:453-455` | source-verified | PASS — INSUFFICIENT_FUNDS before mutation. |
| Capacity | `engine/postharvest.ts:435-440` | source-verified | PASS — CAPACITY_EXCEEDED. |
| Wrong line/crop | `engine/postharvest.ts:417-424` | source-verified | PASS — NON_ORNAMENTAL_LOT / INVALID_UNIT. |
| Duplicate pass | `engine/postharvest.ts:476-484` | source-verified | FAIL — PH-03: suffixed id minted, no DUPLICATE_BATCH. |
| Blocked lien sale | `market-channels.ts:593-609` | source-verified | PASS — SALE_REQUIRES_LIEN_RELEASE. |

## Complete trace

1. Public tools: build/process/status plus sale outlets.
2. All rejection branches return incoming state unchanged.
3. Retry: acquire funds, wait for capacity reset, use the correct line, release lien, or sell graded stock.
4. Night guards: dated spoilage rejects expired stock non-destructively.
5. Observability: specific codes with data; alerts disclose enabling tools.
6. Invariants and ledger balance hold on every rejection.

## Findings touching this stage

See `findings-and-fixes.md` for the ranked list. Stage-relevant IDs: PH-03. Every material claim above is labelled `source-verified` (direct current-source read) or, where noted, `historical`. No runtime dispatcher probe was authorized, so no stage is marked `runtime-probed`.

## Renewal (current source)

Renewed 2026-11-30 against current `src/farmbench`; the historical stage analysis above is retained. For **failure modes and recovery**, the current source is partially functional: `engine/value-added-processing.ts#buildProcessingLine/#processValueAddedBatch/#advanceProcessingNight`, `engine/postharvest.ts#postharvestProduceGrade`, `engine/crop-quality.ts#harvestGradeForCrop/#publishedTestWeightBandForCrop`, `engine/infrastructure-assets.ts#FLOWER_COOLER_CAPITAL_CENTS`, `engine/observe-alerts.ts#VALUE_ADDED_PENDING_EXPIRY_DAYS`, `tools/registry/value-added-processing.ts#process_value_added_batch`. The open item on this stage is VF4 (Packaged shelf-life bonus is not reachable from the provider-visible tool schema). No runtime provider or full test suite was run.
