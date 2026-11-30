# Stage 05 — Sale gate and price authority — Freezing line

**Stage verdict:** Fully functional except noted (source-verified)

`finishedGoodPriceCentsPerKg` is the only register authority; both outlets ignore caller prices and enforce the same gate. Status revenue figure diverges from realised direct price (VF1); produce-only outlet boundary (VF3).

## Evidence matrix

| Claim | Source symbol | Evidence class | Result |
|---|---|---|---|
| Register price authority | `engine/value-added-processing.ts#finishedGoodPriceCentsPerKg:195-203` | source-verified | PASS — `processed_freezing` → 1,500¢/kg. |
| Gate authority | `engine/value-added-processing.ts#finishedGoodSaleGate:423-457` | source-verified | PASS — traceability + inherited withdrawal. |
| sell_direct caller-proof | `tools/registry/market-channels.ts:384,660-699,928-947` | source-verified | PASS — engine price; caller price/grade keys echoed in `ignoredArgs`. |
| sell_product caller-proof | `tools/registry/markets.ts#sellFinishedGoodLot:116-218,689-718` | source-verified | PASS — engine price only; lien, spoiled and gate checks. |
| Every outlet same gate | `market-channels.ts:675-687 / markets.ts:147-187` | source-verified | PASS — both call `finishedGoodSaleGate` and spoiled check. |
| Realised vs status price | `tools/registry/value-added-processing.ts:114-116 / market-channels.ts:928-947` | source-verified | FAIL — VF1: channel premium/standing are absent from status. |
| Outlet reachability | `tools/registry.ts#LIVESTOCK_ONLY_TOOLS:702-712` | source-verified | PARTIAL — VF3: `sell_product` livestock-gated. |

## Complete trace

1. Public tools: `sell_direct` (domain `markets`, phase `M/A/E`) and `sell_product` (same; livestock domain only).
2. Price: `finishedGoodPriceCentsPerKg(productId)` resolves the register from the persisted `processed_*` id; no caller price is read.
3. Settlement: sell_direct applies channel premium and buyer standing then settledLotPriceCents; sell_product sells at the register via sellSpotLot.
4. Gates: spoiled batch → `EXPIRED_PRODUCT`; traceability/withdrawal → gate code; lien → `SALE_REQUIRES_LIEN_RELEASE` with `enablingTool`.
5. Observation: status advertises register price and expected revenue; cash and buyer standing post once.
6. Invariants: `assertStateInvariants` holds; no caller can set a price or clear a gate.

## Findings touching this stage

See `findings-and-fixes.md` for the ranked list. Stage-relevant IDs: VF1, VF3. Every material claim above is labelled `source-verified` (direct current-source read) or, where noted, `historical`. No runtime dispatcher probe was authorized, so no stage is marked `runtime-probed`.

## Renewal (current source)

Renewed 2026-11-30 against current `src/farmbench`; the historical stage analysis above is retained. For **sale gate and price authority**, the current source is partially functional: `engine/value-added-processing.ts#buildProcessingLine/#processValueAddedBatch/#advanceProcessingNight`, `engine/postharvest.ts#postharvestProduceGrade`, `engine/crop-quality.ts#harvestGradeForCrop/#publishedTestWeightBandForCrop`, `engine/infrastructure-assets.ts#FLOWER_COOLER_CAPITAL_CENTS`, `engine/observe-alerts.ts#VALUE_ADDED_PENDING_EXPIRY_DAYS`, `tools/registry/value-added-processing.ts#process_value_added_batch`. The open item on this stage is VF4 (Packaged shelf-life bonus is not reachable from the provider-visible tool schema). No runtime provider or full test suite was run.
