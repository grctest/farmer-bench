# Stage 12 — Unsellable and failed output (pumpkin)

Verdict: **Partially functional**. Rejection codes, no-hard-gate fallback and invariant guards are live; the documented pumpkin-specific failure modes (chill, rot, immature, frost-damaged output) have no persisted state or price consequence. Finding IDs: PF-01, PF-02, PF-04.

## Evidence matrix

| Claim | Evidence | Source symbol / file:line | Class |
|---|---|---|---|
| Contract-gate failure fallback | Pass (fallback only) | `contractSettlementMode` → `spot_fallback`, `CONTRACT_FALLBACK_FACTOR = 0.8` (`timing-curves.ts:813-822`), applied `crop-completion.ts:953-955`; no hard stop (PF-02) | source-verified |
| Rejected for bruising / immaturity | Fail | no pumpkin bruise/immature grade (PF-04, PF-10); `ELEVATOR_REJECTED` grain-moisture gate not applicable to `lb` produce lot (`markets-tool-sell-spot.ts:304-312`) | source-verified |
| Chill below 10 °C / rot past 7–14 d | Fail | no produce holding clock (PF-01); `chilling injury` exists only as catalog text (`grain-handling.json:267`) | source-verified |
| Frost-damaged in field | Partial | `frostHarvestGate` requires override and stamps `frostQualityRisk` (`registry-work-order-harvest.ts:255-273`), lot `frostFactor` (`crop-completion.ts:1122`); no separate unsellable frost lot | source-verified |
| Direct/spot sale at grade haircut | Pass | `GRADE_DISCOUNTS`, `qualityAdjustedPriceCents` (`market-sale-paths.ts:22-69`) applied across outlets | source-verified |
| `mycotoxinRiskIndex` where relevant | Pass (grain only) | `markets-tool-sell-spot.ts:381-393` suspects 'sample' at risk ≥50; for pumpkin `moisturePct` null → 14% fallback (PF-11) | source-verified |
| `advanceStoredCropQuality` + `assertStateInvariants` prevent cash mint / double sale | Partial | invariants enforce unique lot ids (`invariants.ts:806-809`), non-negative quantities (`:892-895`), stock sanity; `sellSpotLot` decrements same lot (`:654`); produce loss mechanic absent (PF-01) | source-verified |
| Hard stop where nothing can be sold | Fail | no crop-specific `UNSELLABLE_LOT`/compost/feed diversion path for pumpkin; `sell_spot` will price any positive lot | source-verified |

## Full trace

- **Public tool/action + exact schema.** `sell_spot` (`lotId|lot_id`), `sell_direct` (channel/crop), `settle_elevator`, `sell_bulk_lot`, `manage_storage`, `harvest_field` with `frostOverride`, `terminate_crop`.
- **Registration/availability predicate.** markets/storage/field_work domains at `tools/registry.ts:147,149,156,134`; `sell_product` crop rejection with redirect (`tool-catalog.md:29`).
- **Handler.** `sellSpot` grain moisture rejection (`:304-327`) with `enablingTool: 'manage_storage'`; `settledLotPriceCents` (`:397`) → `sellSpotLot` (`:488`); `settle_elevator` grade discount path (`logistics.ts:1201-1306`).
- **Engine mutation.** `sellSpotLot` removes quantity from the named lot and posts cash/`crop_sales` ledger; rejected orders state unchanged; no lot minted on failure.
- **Scheduler/Night caller.** market-system night settlement of due contracts/limit orders (`market-system.ts:253-260`); inventory shrink nightly.
- **Persisted state + invariants.** ledger balanced (`ledger.ts#assertLedgerBalanced`), inventory lot ids unique and integer (`invariants.ts`), work-order terminal status filtering in `buildObservation` (lat.md/tools.md:23).
- **Observation/alert.** `get_field_status`/`get_market_prices`/`get_observation` expose status; specific rejection codes (`ELEVATOR_REJECTED`, `FROST_RISK`, `NON_GRAIN_STORAGE_PROFILE`) with enabling tools; no `UNSELLABLE` alert.
- **Ledger/NAV settlement.** cash/crop-sales posting; `scoring.ts` NAV; no feed/compost diversion ledger path for produce.
- **Source symbols.** `engine/timing-curves.ts#contractSettlementMode:813`, `#CONTRACT_FALLBACK_FACTOR:822`; `engine/market-sale-paths.ts#GRADE_DISCOUNTS:22`; `tools/registry/markets-tool-sell-spot.ts:304-397`; `engine/state/invariants.ts#assertStateInvariants:89`.
- **Evidence class.** source-verified.
