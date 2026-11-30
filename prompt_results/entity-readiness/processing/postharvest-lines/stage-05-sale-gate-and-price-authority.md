# Stage 05 — Sale gate and price authority — postharvest lines

**Stage verdict:** Partially functional (source-verified)

Graded crop lots price from persisted booked value and pass withdrawal/spoilage gates at both outlets; the prompt's per-grade register authority is stale (PH-04).

## Evidence matrix

| Claim | Source symbol | Evidence class | Result |
|---|---|---|---|
| Graded price authority | `engine/value-added-processing.ts#gradedLotPriceCentsPerKg:314-322` | source-verified | PASS — round(valueCents/quantity). |
| Graded sale gate | `engine/value-added-processing.ts#gradedLotSaleGate:334-360` | source-verified | PASS — withdrawal + expired. |
| Both outlets | `market-channels.ts:635-688 / markets.ts:150-187` | source-verified | PASS — gate enforced; caller price ignored. |
| Per-grade register claim | `PROCESSING_LINES` | source-verified | FAIL — PH-04: no per-grade ¢/kg table; settledLotPriceCents caps quote. |

## Complete trace

1. Public tools: `sell_direct`, `sell_product` (livestock-gated) and specialty outlets.
2. Price: graded lots use booked value; `settledLotPriceCents` applies grade/standing/delivery adjustments; no caller price.
3. Gates: `WITHDRAWAL_ACTIVE`, `EXPIRED_PRODUCT`, lien release; rejection codes with enabling tools.
4. Observation: status reveals grade age; alerts name `sell_direct`.
5. Ledger: sale posts cash/crop-sales once; buyer standing updated.
6. Invariants: `assertStateInvariants` holds; caller labels cannot regrade.

## Findings touching this stage

See `findings-and-fixes.md` for the ranked list. Stage-relevant IDs: PH-04. Every material claim above is labelled `source-verified` (direct current-source read) or, where noted, `historical`. No runtime dispatcher probe was authorized, so no stage is marked `runtime-probed`.

## Renewal (current source)

Renewed 2026-11-30 against current `src/farmbench`; the historical stage analysis above is retained. For **sale gate and price authority**, the current source is partially functional: `engine/value-added-processing.ts#buildProcessingLine/#processValueAddedBatch/#advanceProcessingNight`, `engine/postharvest.ts#postharvestProduceGrade`, `engine/crop-quality.ts#harvestGradeForCrop/#publishedTestWeightBandForCrop`, `engine/infrastructure-assets.ts#FLOWER_COOLER_CAPITAL_CENTS`, `engine/observe-alerts.ts#VALUE_ADDED_PENDING_EXPIRY_DAYS`, `tools/registry/value-added-processing.ts#process_value_added_batch`. The open item on this stage is VF4 (Packaged shelf-life bonus is not reachable from the provider-visible tool schema). No runtime provider or full test suite was run.
