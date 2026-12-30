# 9. Interaction with crops, livestock and storage

## Verdict: Partially functional

## Evidence matrix

| Gate | Result | Evidence (source-verified) |
|---|---|---|
| Stored roots degrade from real days + conditions | PASS | `advanceStoredCropQuality` (`crop-quality.ts:1319`) runs Night; elapsed days from persisted `storedYearIndex`/`storedDay` (harvest-stamped, **RC-05**); condition factors from temperature/RH/clamp/ventilation/condition; cwt and `valueCents` shrink; `regradedRootGrade` updates grade. |
| Grade reaches sale price at every outlet | PASS | `sell_spot` (`markets-tool-sell-spot.ts:632`), `sell_direct`, `market-channels`, `logistics`, `markets` all call `settledLotPriceCents` (`market-sale-paths.ts:645`) with `lotQualityPricingInputs`, which includes `storageQuality` → `rootStorageSettlementDock` cap and `gradeAdjustedMarketPriceCents`. `deliver_to_coop` is bu-only, so root lots use spot/direct. |
| Frosted/over-held lot earns less | PASS | `regradedRootGrade` + `rootStorageSettlementDock` + `valueCents` shrink; `settledLotPriceCents` caps payable at `gradeAdjusted × (1 - storageDock)` even before a Night pass. |
| Culled/spoiled roots diverted to feed without duplicating cwt | PASS (shared) | Generic `donate`/`feed`/disposal paths consume the same lot via `settleInventoryDisposal`/`consumeInventory`; no root-specific duplication path found. No dedicated "root cull" action. |
| Store cannot report lot sold and in inventory | PASS | `sellSpotLot` decrements or removes the lot in the same state mutation; `sell_direct` uses the resolved lot id. |
| Root lot cannot enter a grain bin to bypass decay | PASS | `store_grain` refuses non-bu units and non-grain/oilseed handling class (`storage.ts:2690-2730`); `rootMoveResult` returns `INVALID_ROOT_STRUCTURE` when destination is a bushel store (`storage.ts:760`). |
| Agronomy charge / livestock interaction | PASS (out of scope) | No root-ringed livestock coupling; feed conversion is via shared inventory consumption. |

## Complete trace

- Night: `advanceStoredCropQuality` (root branch `crop-quality.ts:1520-1717`) + `applyRootFrostExposure`.
- Sale: `sell_spot` → `settledLotPriceCents` → `rootStorageSettlementDock`; `marketPrice` for `potato` (1200 c/cwt) and `sugar_beet` (4800 c/t) (`markets.ts:408-419`).
- Persisted: `lot.grade`, `lot.quantity`, `lot.valueCents`, `storageQuality`.
- Ledger: cash/receivables posted by `sellSpotLot`; no double posting.

## Findings

- **RC-05** (Medium) — decay clock starts at harvest, not storage.
- **RC-02** (High) — grade cannot reflect a cure interruption because no cure phase exists.

## Status

- Evidence class: `source-verified`
- Runtime probe: not performed
- Outcome: degradation reaches price; clock and cure gaps
