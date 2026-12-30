# Stage 3: Published discount helpers

## Scope

Find live callers for `moistureDiscountCents`; is it used anywhere in a real sale?

## Docs consulted

- `lat.md/crops.md#Harvest grading and settlement` — promises a 2%-per-point moisture discount and describes the helper as part of harvest settlement.
- `lat.md/enterprise-economics.md#Chains and sale paths` — identifies `settledLotPriceCents` as the payable-price authority.
- `lat.md/crop-operations.md#Valuation and moisture` — describes the moisture/loss coupling.

## Live-caller trace (`source-verified`)

| Helper | Callers in `src/` | Reaches cash? |
|---|---|---|
| `harvest.ts#moistureDiscountCents` | only `harvest.ts#moistureSettlementPreview` ([harvest.ts:1049](/workspace/farmer-bench/src/farmbench/engine/harvest.ts:1049)) | **No** — only printed by observation and the `settle_elevator` response |
| `harvest.ts#drydownMoisture` | only `harvest.ts#moistureSettlementPreview` ([harvest.ts:1054](/workspace/farmer-bench/src/farmbench/engine/harvest.ts:1054)) | **No** — and every caller uses the default 0 days |
| `harvest.ts#moistureSettlementPreview` | `observe-views.ts:1665` (sale row) and `logistics.ts:2046` (settlement response) | **No** — output fields are `moistureDiscountCents` / `projectedMoisturePct` |
| `elevator.ts#elevatorScaleShrink` | `community.ts:736,1101`, `marketing-contracts.ts:1379,1389`, `market-system.ts:1843` | **Yes** (co-op, forward contract, limit-order fill); spot/elevator use equivalent `wetLotSettlementAdjustment` math |
| `elevator.ts#elevatorDryingFeeCents` | `community.ts:747,1112`, `marketing-contracts.ts:1406`, `elevator.ts:602` (`elevatorBuyerAlternatives`) | **Yes** via co-op/forward; ranking is advisory; spot/elevator use equivalent `wetLotSettlementAdjustment` math |
| `crop-quality.ts#grainGradeAfterDrying` | `drying.ts:945,2511`, `storage.ts:1408,1684`, `automation-effects.ts:694,750` | **Yes** — `dry_batch` rewrites grade |
| `drying.ts#estimateDrying` | `storage.ts:2408` (`manage_storage estimate`), `observe-views-slices.ts:621`, `drying.ts:888` (`dryGrainLot`) | Preview; feeds the live `dry_batch` decision |
| `crop-completion.ts#estimateHarvestMoisture` | `crop-completion-harvest.ts:832`, `crop-zone-commit.ts:424`, `observe-views.ts:4321` | **Yes** — writes lot moisture and harvest grade |

## Runtime evidence (`runtime-probed`, seed 1, 1,000 bu 20% corn)

- `moistureDiscountCents(460, 20, 15.5, 0.02)` = **41c/bu** → 41,000c on 1,000 bu.
- `moistureSettlementPreview(460, 20)` = `{ moistureDiscountCents: 41, projectedMoisturePct: 20 }`.
- `settle_elevator` on the same lot paid **347,663c**: `932.5 paid bu × 405c − 30,000c drying − 51,474c grade discount` = 347,663c. There is **no** moisture-discount ledger line.
- Total value lost versus a dry US No. 1 lot at 460c is 460,000 − 347,663 = **112,337c**. The advisory `moistureDiscountCents` understates the actual wet penalty by ~71,337c at this moisture.
- The sale response prints `moistureDiscountPreviewCents: 46` (`settle_elevator` uses `dryingGate = 15`) while the observation prints `41` (`15.5` default), so even the advisory number is inconsistent.

## What is broken or missing

1. **`moistureDiscountCents` is a dead cash mechanic.** It is a published helper and a displayed number, but no settlement path charges it. The real cash path is grade discount + scale shrink + drying fee. An agent planning around the helper will mis-price wet grain.
2. **`drydownMoisture` is effectively dead.** Its only caller passes 0 days, so `projectedMoisturePct` is always the current moisture.
3. **The docs name the wrong authority for wet-grain discount.** `lat.md/crops.md#Harvest grading and settlement` says `moistureDiscountCents` prices wet grain; in code it is display-only.
4. **Two preview standards produce different numbers** (41 vs 46) for the same lot.

## Fixes

- Choose one cash authority. Short term: remove `moistureDiscountCents` / `moistureSettlementPreview` from the documented settlement story and the `settle_elevator` response (or rename the response field `advisoryMoistureDiscountPreviewCents` and document that it is not charged). Long term: if the per-point moisture discount is intended to be the real mechanic, charge it once in `wetLotSettlementAdjustment` (with the grade table no longer double-charging moisture) and make the ticket show the line.
- Call `drydownMoisture` with an actual forecast horizon or remove `projectedMoisturePct`; do not ship a zero-day projection.
- Update `lat.md/crops.md#Harvest grading and settlement` and `lat.md/crop-operations.md#Valuation and moisture` to name `estimateHarvestMoisture`, `wetLotSettlementAdjustment` and `settledLotPriceCents` as the live authorities.
- Pass a single `standardMoisturePct` (the catalog `elevator_drying_gate_pct`) to every preview call.

## Evidence

- `source-verified`: the call table above; `harvest.ts#1039-1056`; `market-sale-paths.ts#495-570`; `elevator.ts#168-256`.
- `runtime-probed`: 41 vs 46 preview; 347,663c actual settlement; no moisture-discount ledger entry.
