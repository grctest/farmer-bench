# Stage 04 — Shelf life and spoilage — postharvest lines

**Stage verdict:** Fully functional (source-verified)

`advancePostharvestNight` ages dated graded lots once past 7 days and posts a cash-neutral write-down; both night passes have live callers.

## Evidence matrix

| Claim | Source symbol | Evidence class | Result |
|---|---|---|---|
| Night caller | `engine/labor-system.ts:692` | source-verified | PASS — advancePostharvestNight runs nightly. |
| Dated life | `engine/postharvest.ts:573-595` | source-verified | PASS — gradedAt + 7-day life, once. |
| Spoilage share | `engine/postharvest.ts:597-603` | source-verified | PASS — reuses SHELF_LIFE_SPOILAGE_SHARE=0.6. |
| Ledger write-down | `engine/postharvest.ts:604-623` | source-verified | PASS — losses/inventory, cash-neutral. |
| Sale gate | `market-channels.ts:635-654` | source-verified | PASS — gradedSpoiled → EXPIRED_PRODUCT. |

## Complete trace

1. Public tool: none dedicated; the status tool exposes grade age and spoiled flag.
2. Scheduler/Night: `advancePostharvestNight` invoked from the shared night pass (`labor-system.ts:692`).
3. Engine mutation: expired lot value scaled to 40%, `gradedSpoiled = true`, one ledger posting.
4. Observation: `postharvestAlerts` emits a dated shelf-life alert with `enablingTool: 'sell_direct'` (`observe-alerts.ts:1473-1495`).
5. Sale: `gradedLotSaleGate` and spoiled check block expired lots at both outlets.
6. Invariants: cash-neutral; no cash mint.

## Findings touching this stage

See `findings-and-fixes.md` for the ranked list. Stage-relevant IDs: none. Every material claim above is labelled `source-verified` (direct current-source read) or, where noted, `historical`. No runtime dispatcher probe was authorized, so no stage is marked `runtime-probed`.

## Renewal (current source)

Renewed 2026-11-30 against current `src/farmbench`; the historical stage analysis above is retained. For **shelf life and spoilage**, the current source is partially functional: `engine/value-added-processing.ts#buildProcessingLine/#processValueAddedBatch/#advanceProcessingNight`, `engine/postharvest.ts#postharvestProduceGrade`, `engine/crop-quality.ts#harvestGradeForCrop/#publishedTestWeightBandForCrop`, `engine/infrastructure-assets.ts#FLOWER_COOLER_CAPITAL_CENTS`, `engine/observe-alerts.ts#VALUE_ADDED_PENDING_EXPIRY_DAYS`, `tools/registry/value-added-processing.ts#process_value_added_batch`. The open item on this stage is VF4 (Packaged shelf-life bonus is not reachable from the provider-visible tool schema). No runtime provider or full test suite was run.
