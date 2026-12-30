# Unit integrity

## Scope

A root-weight or bunch unit lot must not be accepted by an outlet that expects another unit.

## What the design promises

- `lat.md/marketing-channels.md#Unit-aware crop sale routing` — `bushelOnlyLotBlock` is the shared fail-closed gate; root-weight lots must use spot/direct because `haul_load` refuses non-`bu` lots; the redirect is advisory and mutates nothing.
- `lat.md/flowers.md#Markets and settlement` — florist channels accept bunches only; `oil_crush` accepts oilseed sunflower in pounds.
- `src/farmbench/tools/registry/market-sale-redirect.ts#cropSaleRedirectFor` returns the redirect with the named lot and its unit.

## Source verification

| Symbol | Role | Evidence |
|---|---|---|
| `src/farmbench/engine/market-sale-paths.ts#bushelOnlyLotBlock` | flower/bunch fail-closed gate | source-verified, runtime-probed |
| `src/farmbench/engine/elevator.ts#assertLotSaleable` | only applies bushel-only to ornamental lots; returns `null` for non-`bu` non-flower lots | source-verified, runtime-probed |
| `src/farmbench/tools/registry/markets-tool-sell-spot.ts` | checks catalog base unit for price conversion but does not refuse a mismatched lot unit | source-verified, runtime-probed |
| `src/farmbench/tools/registry/market-channels.ts` | `expectedUnit` is undefined for channels with no declared unit, and no catalog-unit comparison occurs | source-verified, runtime-probed |
| `src/farmbench/tools/registry/market-sale-redirect.ts#cropSaleRedirectFor` | pure redirect; echoes `lotId`/`unit` | source-verified, runtime-probed |

## Runtime observations (seed 1)

| Lot | Outlet | Code | Cash delta | Inventory |
|---|---|---|---|---|
| `cut_flowers` 100 `bunch` (`florist_a`) | `sell_spot` | `NON_BUSHEL_LOT` (expected `bu`, actual `bunch`) | 0 | unchanged |
| `cut_flowers` 100 `bunch` | `settle_elevator` | `ELEVATOR_REJECTED` (inner reason: bushel-only outlet cannot settle bunches) | 0 | unchanged |
| `cut_flowers` 100 `bunch` | `sell_direct` `florist_direct` (no cooler built) | `COOLING_REQUIRED` | 0 | unchanged |
| `cut_flowers` 100 `bunch` | `sell_direct` `direct_csa` | `VALIDATION_ERROR` (channel does not accept crop) | 0 | unchanged |
| `potato` 100 `cwt` | `sell_spot` | `OK` 1200/cwt | +119,700 | consumed |
| `potato` 100 `cwt` | `sell_direct` `direct_csa` | `OK` 1332/cwt | +128,700 | consumed |
| `potato` 100 `cwt` (forced `storageStructureId: 'elevator'`) | `settle_elevator` | **`OK` 1200 per cwt used as bushel line item** | +120,000 | consumed |
| `potato` 100 `kg` (synthetic mismatch) | `sell_spot` | **`OK` 1200/unit** | +119,700 | consumed |
| `potato` 100 `kg` (synthetic mismatch) | `sell_direct` `direct_csa` | **`OK` 1332/unit** | +128,700 | consumed |
| `sunflower` 2000 `lb` | `sell_spot` | `OK` 25/lb | +48,079 | consumed |
| `sunflower` 2000 `lb` | `sell_direct` `oil_crush` | `OK` 26/lb | +50,800 | consumed |

## Redirect purity

`cropSaleRedirectFor` was called on states with corn/potato/flower/sunflower lots and returned:

- potato (`cwt`) → `["sell_spot","sell_direct"]` (no `settle_elevator`)
- corn (`bu`) → `["sell_spot","settle_elevator"]`
- cut_flowers (`bunch`) → `["sell_spot","sell_direct"]`
- missing lot → `NO_SUCH_LOT` with echoed `lotId`
- no state mutation and no inventory change (pure function).

`sell_product` on a crop returns `VALIDATION_ERROR` with the redirect payload and leaves inventory unchanged (runtime-probed).

## Gaps

1. **Elevator does not reject non-bushel root lots.** `assertLotSaleable` returns `null` for any non-flower, non-`bu` lot, so a root-weight lot already marked at the elevator settles line-item `quantity × price`. The public `haul_load` refuses non-`bu` lots and `store_grain` refuses non-grain lots, so this requires a forged/foreign `storageStructureId`; defence-in-depth only.
2. **Spot and direct do not compare the lot unit with the crop's catalog quote unit.** `sell_spot` falls back to the per-bushel `destQuote` when `lot.unit` differs from the catalog base unit, and the direct channel treats `expectedUnit` as undefined when the channel declares no unit. A `kg` potato lot therefore settles at the `cwt` quote. Harvest currently mints `cwt`, so this is also a defence-in-depth gap.

## Verdict

- Evidence class: `runtime-probed` + `source-verified`
- Outcome: **Partial** — bunch/flower gates hold; root-weight unit gates are missing at the elevator and against the catalog quote unit (F6).
