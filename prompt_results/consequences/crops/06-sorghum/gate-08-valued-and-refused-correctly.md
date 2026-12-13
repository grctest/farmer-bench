# Gate 8 - Valued and refused correctly (sorghum)

**Verdict: Partial.** Grade/moisture truth is consumed correctly and sorghum is never priced as corn, but two committed artifacts disagree on the reference price.

## Trace tuple

| Field | Evidence |
|---|---|
| Public tool/action and schema | `sell_grain` spot/contract/elevator, donation, feed diversion. |
| Registration and availability predicate | `TOOL_REGISTRY`; elevator severe-moisture gate (18%). |
| Handler | `market-sale-paths.ts#settledLotPriceCents` (:474); `elevator.ts#buildSettlementTicket` (:929). |
| Engine mutation | Lot consumed; cash/receivables posted; grade cannot be upgraded by a caller. |
| Scheduler/Night caller | Sale tool; Night limit orders use the same quote chain. |
| Persisted state | Grade, moisture, test weight, storageQuality. |
| Observation/alert | Refusal reason/disposal in the sale result. |
| Recovery action | Dry, divert to feed, sell at sample. |
| Buyer/disposal gate | `GRADE_DISCOUNTS` (`sample` 0.15, `feed` 0.12, `light test weight` 0.08); `cropQualityRefusal` (no sorghum row). |
| Ledger/NAV settlement | `postLedgerEntry`; ticket lines for shrink/drying/grade/mycotoxin/mixing. |
| Exact source symbols | `settledLotPriceCents` (:474-640); `buildSettlementTicket` (:929); `markets.ts#marketCrop` (:780-784, sorghum is not aliased to corn), `MARKET_PROFILES.sorghum.basePriceCents = 500` (:371-375); `catalog/data/crops/sorghum.json` base 450; `crop-quality.ts#grainTestWeightBand` (:2738-2746 sorghum clamp to 56). |
| Evidence class | source-verified + committed-artifact. Runtime not re-probed. |

## What is correct

- `marketCrop('sorghum')` returns `sorghum`; there is no corn alias, and the
  grain-handling profile is sorghum's own (`grainHandlingCropIdFor` only
  aliases corn_early).
- The 56 lb/bu grade band is sorghum's published row, clamped so a good stand
  cannot drift to a corn-like 60.
- Persisted refusal, bruise, severe moisture and storage mould override the
  caller grade.

## Gap (SO-M2)

`settledLotPriceCents` uses the positive market price when present
(:560-586), so spot sorghum sells at the `MARKET_PROFILES.sorghum` 500 c/bu,
not the catalog `base_price` 450 c/bu the prompt quotes (the catalog value is
only the opening lot fallback). The two committed artifacts disagree by 50
c/bu (11%). Elevator shrink is also null (`grain-handling.json` sorghum), so a
wet lot pays a drying fee without scale shrink (SO-L1).
