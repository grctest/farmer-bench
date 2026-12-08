# Findings and fixes — flower value-added farmer

Fixed setup: seed 42, ruleset `realism_v1`, opening "standard diversified farm", 365 days, runtime **not re-probed**.

## Summary

| Severity | Count |
|---|---|
| Critical | 0 |
| High | 0 |
| Medium | 3 |
| Low | 2 |

---

## FV-01 — Finished-good sale selects a lot by product id, not the requested lot (Medium)

- **Evidence class:** source-verified
- **File/symbol:** `src/farmbench/tools/registry/markets.ts#sellFinishedGoodLot` (lines 170-203)
- **Why:** the handler picks the first lot whose `productId` matches and quantity is positive. With several batches of `processed_bouquet` at different shelf lives, the spoilage/traceability gate and the sale apply to an arbitrary lot, so a fresh lot can be sold while a spoiled one lingers, or a sale can be blocked by an unrelated spoiled lot.
- **Exact fix:** accept and require a `lotId` (fall back to product only when exactly one matching lot exists), and run `finishedGoodSaleGate` on that lot; reject with `AMBIGUOUS_LOT` when several match and none was named.
- **Positive regression:** two `processed_bouquet` lots, one fresh one spoiled; sell by id of the fresh lot → succeeds, spoiled lot untouched.
- **Negative regression:** naming the spoiled lot id → `EXPIRED_PRODUCT`; omitting the id with two matches → `AMBIGUOUS_LOT`.
- **Re-verified (source-verified):** `sellFinishedGoodLot` still finds the first positive-quantity lot by `productId` (`src/farmbench/tools/registry/markets.ts:170-175`) and the later provenance checks (`:180-202`) are keyed to that arbitrary lot, not to a caller-named one. Fix assessment: valid, but scope the new `lotId` requirement to `processed_*` lots - requiring it on the shared `sell_product` path would regress grain sales. `sell_direct` already resolves the lot id (`lat.md/crop-operations.md:98`), so it is the model to copy.

## FV-02 — Expired finished lots are sellable until the Night pass (Medium)

- **Evidence class:** source-verified
- **File/symbol:** `src/farmbench/engine/value-added-processing.ts#finishedGoodSaleGate` (lines 434-469)
- **Why:** the gate blocks only when `batch.spoiled === true`, which is set by `advanceProcessingNight`. Between the expiry moment and the Night close (or if Night is skipped), a lot past `producedDay + shelfLifeDays` can still be sold. Every outlet calls this gate (`markets.ts:203`, `market-channels.ts:810`, `markets-specialty.ts:967`, `market-system.ts:1476`).
- **Exact fix:** compute expiry from the clock inside the gate: `if (now >= producedYearIndex*365 + producedDay + shelfLifeDays) return 'EXPIRED_PRODUCT';` before checking `batch.spoiled`, and keep the Night write-down unchanged.
- **Positive regression:** a lot one day past shelf life but before Night → sale refused.
- **Negative regression:** a lot one day inside shelf life → sale allowed (given traceability).
- **Re-verified (source-verified):** `finishedGoodSaleGate` still checks only `batch?.spoiled === true` (`src/farmbench/engine/value-added-processing.ts:443`) and never compares the clock with `producedYearIndex*365 + producedDay + shelfLifeDays`; the Night pass is the only place that comparison runs (`:931-938`). A pending-expiry alert exists at `VALUE_ADDED_PENDING_EXPIRY_DAYS = 7` (`src/farmbench/engine/observe-alerts.ts:1961-1985`) but it is advisory. Fix assessment: valid; keep the graded postharvest gate (`gradedLotSaleGate`) untouched and add a regression that a spoiled-and-haircut batch is not double-penalised.

## FV-03 - Packaging state is invisible and optional at sale (Medium, corrected)

- **Evidence class:** source-verified
- **File/symbol:** `src/farmbench/tools/registry/value-added-processing.ts#get_value_added_status` (lines 161-206); `ProcessingBatchState.packagingState` (`value-added-processing.ts:402-405`)
- **Why:** `packaged` is accepted by the tool and changes cost and shelf life (`295-296`, `750-752`, `799-805`), but status never reports it and no gate requires it. An agent cannot tell which lots were packaged, and a buyer has no packaging signal. The prompt's "packaging engine-only" note is half-stale: the tool now passes it, the observability half is still open.
- **Exact fix:** include `packaged`/`packagingCostCents` in each finished row of `get_value_added_status` and in `valueAddedAlerts`; if packaging is meant to matter at sale, add a `packagingRequired` check to the flower sale gate.
- **Positive regression:** process with `packaged: true` → status reports `packaged: true` and shelf life +7.
- **Negative regression:** unpackaged batch → status reports `packaged: false` and no packaging cost.
- **Re-verified / corrected (source-verified):** the observability half is largely resolved. `get_value_added_status` returns the raw batch records (`src/farmbench/tools/registry/value-added-processing.ts:166`), and `ProcessingBatchState.packagingState` (`src/farmbench/engine/value-added-processing.ts:402-405`) is part of each record; the specialty settlement also discloses `packaged` and `packagingCostCents` (`src/farmbench/tools/registry/markets-specialty.ts:1709-1710`). What remains true: the per-finished-lot rows do not join the packaging state, no alert mentions it, and no sale gate requires or prices it - an unpackaged batch sells identically. Severity Medium now rests only on the missing sale-side consequence; the observability claim should be downgraded to Low.
- **Improved fix:** add `packagingState` to each finished-lot row in `get_value_added_status`, and if packaging is meant to matter at sale, gate it per channel or per new batch - a blanket `packagingRequired` check would block every existing unpackaged lot, so it must not be retroactive.

## FV-04 — In-code finished-good prices with no catalog rows (Medium)

- **Evidence class:** source-verified
- **File/symbol:** `src/farmbench/engine/value-added-processing.ts#PROCESSING_LINES` (comment lines 48-54)
- **Why:** `salePriceCentsPerKg` is a provisional in-code register because the product catalog has no `processed_*` rows. Prices are not buyer-calibrated and cannot be overridden by catalog data (VA-06 still open).
- **Exact fix:** add `processed_bouquet`, `processed_wreath`, `processed_dried_flowers` (and the other line outputs) to the product catalog with price/provenance, and make `finishedGoodPriceCentsPerKg` read the catalog with the in-code value only as a documented fallback.
- **Positive regression:** catalog price present → sale uses the catalog price.
- **Negative regression:** unknown `processed_*` product → `UNKNOWN_PRODUCT` rather than a silent zero.
- **Re-verified (source-verified):** the ornamental prices are still in-code (bouquet 4,200c/kg at `src/farmbench/engine/value-added-processing.ts:168`, wreath 3,600 at `:181`, dried 5,800 at `:194`) with the provisional-register comment at `:48-54`, and the catalog has no `processed_*` rows (`grep processed_ src/farmbench/catalog --include *.json` -> none). The negative regression is partly already true: `finishedGoodPriceCentsPerKg` returns undefined for an unknown kind and `sellFinishedGoodLot` returns `UNKNOWN_PRODUCT` (`markets.ts:159-162`). Fix assessment: valid; make the catalog read additive with the in-code value as a documented fallback so existing saves keep pricing.

## FV-05 — Stale prompt/audit leads (Low)

- **Evidence class:** source-verified
- **File/symbol:** `src/farmbench/engine/value-added-processing.ts#PROCESSING_LINES` (lines 157-195), `#rawInputProductId` (lines 247-255)
- **Why:** the prompt says there are no bouquet/wreath/dried-stem product ids and no flower raw-input id. Current source defines all three ornamental lines and maps `cut_flowers`/`sunflower_flowers` to `'flower'`. Dated-audit line numbers are leads only.
- **Exact fix:** update the audit prompt/notes to the current symbol names and stop listing these as missing.
- **Positive regression:** doc check that every cited missing id is absent from source.
- **Negative regression:** re-adding a "missing bouquet line" claim must fail against `PROCESSING_LINES`.
- **Re-verified (source-verified):** the three ornamental profiles are still in `PROCESSING_LINES` (`src/farmbench/engine/value-added-processing.ts:157-195`) and `rawInputProductId` maps `cut_flowers`/`sunflower_flowers` to `flower` (`:247-255`; the stage-2 doc's `228-254` is a stale range). Fix assessment: valid - it is a prompt/notes update, no source change.

## Enhancement pass summary

| Finding | Disposition | Basis |
|---|---|---|
| FV-01 | Confirmed | Lot chosen by product id (`markets.ts:170-175`) |
| FV-02 | Confirmed | Gate ignores clock expiry (`value-added-processing.ts:443`); Night-only spoilage |
| FV-03 | Corrected | `packagingState` is in the `batches` payload and specialty provenance; only the sale-side requirement is missing |
| FV-04 | Confirmed | In-code `processed_*` prices, no catalog rows |
| FV-05 | Confirmed | Prompt leads stale against current source |

Counts: confirmed 4 / corrected 1 / invalidated 0 / new 0.
