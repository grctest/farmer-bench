# Stage 07 — Observation and alerts — Freezing line

**Stage verdict:** Partially functional (source-verified)

`get_value_added_status` and `buildObservation` disclose lines, batches, finished lots and register price; the compact observation and spoilage alert omit derived age (VF2).

## Evidence matrix

| Claim | Source symbol | Evidence class | Result |
|---|---|---|---|
| Status read-only tool | `tools/registry/value-added-processing.ts#get_value_added_status:89-132` | source-verified | PASS — phase `*`, read-only, profiles + finished lots. |
| Observation wiring | `engine/observe.ts:3123` | source-verified | PASS — `valueAddedObservation` embedded in buildObservation. |
| Spoilage alert | `engine/observe-alerts.ts#valueAddedAlerts:1419-1432` | source-verified | PARTIAL — spoiled count only, no enabling tool. |
| Age / expiry disclosure | `engine/observe-alerts.ts#valueAddedObservation:1435-1446` | source-verified | FAIL — VF2. |
| Next enabling tool | `tools/registry/value-added-processing.ts:49,81 / market-channels.ts:684` | source-verified | PASS — descriptions/redirect name `sell_direct`; gate rejections name enabling tools. |

## Complete trace

1. Public tool: `get_value_added_status` (read-only) plus the generic `buildObservation` observer.
2. Registration: one status entry, phase `*`, no domain prerequisite.
3. Engine: status derives finished-lot rows from `state.inventory` filtered by `VAL-LOT-` prefix; price from `finishedGoodPriceCentsPerKg`.
4. Alerts: `valueAddedAlerts` emits one spoilage alert when any batch is spoiled; `postharvestAlerts` carries dated age for graded lots.
5. Recovery: rejection codes (`EXPIRED_PRODUCT`, gate codes, `SALE_REQUIRES_LIEN_RELEASE`) are specific and non-destructive and carry enabling tools.
6. Persistence: read-only tools never mutate state.

## Findings touching this stage

See `findings-and-fixes.md` for the ranked list. Stage-relevant IDs: VF2. Every material claim above is labelled `source-verified` (direct current-source read) or, where noted, `historical`. No runtime dispatcher probe was authorized, so no stage is marked `runtime-probed`.

## Renewal (current source)

Renewed 2026-11-30 against current `src/farmbench`; the historical stage analysis above is retained. For **observation and alerts**, the current source is partially functional: `engine/value-added-processing.ts#buildProcessingLine/#processValueAddedBatch/#advanceProcessingNight`, `engine/postharvest.ts#postharvestProduceGrade`, `engine/crop-quality.ts#harvestGradeForCrop/#publishedTestWeightBandForCrop`, `engine/infrastructure-assets.ts#FLOWER_COOLER_CAPITAL_CENTS`, `engine/observe-alerts.ts#VALUE_ADDED_PENDING_EXPIRY_DAYS`, `tools/registry/value-added-processing.ts#process_value_added_batch`. The open item on this stage is VF4 (Packaged shelf-life bonus is not reachable from the provider-visible tool schema). No runtime provider or full test suite was run.
