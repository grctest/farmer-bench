# Stage 4 — Single grade gate

## Scope

`effectiveGradeForLot` is the one grade every outlet consumes; a `sample` lot cannot settle at a better price through a caller label.

## Trace (evidence class: source-verified)

| Element | Detail |
|---|---|
| Public tool | `sell_spot` (`markets-tool-sell-spot.ts:123`), `settle_elevator` (`logistics.ts:1486`), `sell_direct` (`market-channels.ts:499`), `settle_specialty_contract` (`markets-specialty.ts:828`), plus the sale readouts on `get_market` |
| Handler | `spotQuoteForLot` (`src/farmbench/engine/markets.ts:882`) and `sellSpotLot` (`markets.ts:1058`) call `effectiveGradeForLot`; `settle_elevator` calls it (`logistics.ts:1870`); `directSaleEffectiveGrade` calls it (`market-channels.ts:212`); `settle_specialty_contract` does **not** — it builds its grade from persisted `lot.grade` (`markets-specialty.ts:1381`) and relies on `settledLotPriceCents` re-derivations only (F1) |
| Engine mutation | `effectiveGradeForLot` (`src/farmbench/engine/drying.ts:1474`) is the single authority: it caps a lot to `sample` for a persisted `refusalReason`, `cropQualityRefusal`, bruise, chilling and the heating/mycotoxin risk (`ownMycotoxinRiskIndexForCoStorage` + `coStoredMycotoxinRisk` at `drying.ts:1653`). `sellSpotLot` also forces the canonical quote whenever `effectiveGradeForLot(lot) === 'sample'`, regardless of a state-derived price flag (`markets.ts:1058`). |
| Night caller | `advanceStoredCropQuality` (`crop-quality.ts:1319`) rewrites persisted grade; `applyCoStoredRiskIndexesNight` (`drying.ts:1686`) refreshes the co-storage risk indexes that `effectiveGradeForLot` reads |
| Observation | `get_storage_status` publishes `mycotoxinIndex`, `heating`, `sampleGradeThreshold` and per-lot risk (`observability.ts:247`); market readouts publish the effective `grade` |
| Ledger effect | Indirect — the effective grade prices settlement. A `sample` lot settles at the engine sample quote; only the specialty outlet can differ (F1) |
| Source symbols | `src/farmbench/engine/drying.ts#effectiveGradeForLot`, `#ownMycotoxinRiskIndexForCoStorage`; `src/farmbench/engine/markets.ts#spotQuoteForLot`, `#sellSpotLot`; `src/farmbench/engine/market-sale-paths.ts#settledLotPriceCents` |
| Evidence class | source-verified |

## Outlet-by-outlet gate check

| Outlet | Uses `effectiveGradeForLot`? | Sample lot gated? | Quarantine/food-safety hold? |
|---|---|---|---|
| `sell_spot` | yes (`markets-tool-sell-spot.ts`, `markets.ts:882/1058`) | yes | yes (`lotSettlementGuard` default) |
| `settle_elevator` | yes (`logistics.ts:1870`) | yes | yes (`lotSettlementGuard`, `logistics.ts:1631`) |
| `sell_direct` | yes (`market-channels.ts:212`) | yes | yes (`lotSettlementGuard`, `market-channels.ts:964`) |
| `settle_specialty_contract` | **no** (raw `lot.grade`, `markets-specialty.ts:1381`) | **only partial** — DON/germination/bruise/moisture recomputed in `settledLotPriceCents`, but heating/wet-holding/chilling/co-stored risk is not applied | **no** — `lotSettlementGuard({..., foodSafety:false})` (`markets-specialty.ts:986`) |

## Stage verdict

**Partially functional (source-verified) — F1 (High, OPEN).** The single gate exists and is the sole authority at spot, elevator and direct outlets; `settle_specialty_contract` does not consume it and skips the food-safety hold, so a heating wet lot (persisted `US No. 1`, high `wetHoldingHours`/`grainTemperatureC`) resolves to `sample` at every other outlet but settles at the persisted grade through the specialty contract. Not runtime-probed.

**Post-implementation status:** F1 is closed and verified — `settle_specialty_contract` now prices non-flower lots through `settlementGradeForLot` (the shared `effectiveGradeForLot` + bin-spread gate) and refuses a quarantined lot with `LOT_QUARANTINED`. See [findings-and-fixes.md](findings-and-fixes.md#implementation-status) and [verification.md](verification.md).
