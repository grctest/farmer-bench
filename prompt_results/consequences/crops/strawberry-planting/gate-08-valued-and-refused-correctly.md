# Gate 8 — Valued and refused correctly

**Gate:** provisional lots sell only at their haircut book value with the same grade/lien truth; no caller
label removes the haircut or routes through a weaker outlet.
**Verdict: PARTIAL (F2, F3, F9, F11).**

| Trace element | Record |
|---|---|
| Public tool/action and schema | `sell_perennial_fruit` (150.55, `lotId`/`lot_id`), `harvest_perennial_block`, `donate`, `sell_direct`, `process_value_added_batch`, `sell_product`, `pledge_collateral`. |
| Registration/availability predicate | All `M/A/E`; disposal branches depend on the lot grade and outlet. |
| Handler | `sellPerennialFruitLot` through `sell_perennial_fruit.invoke`; disposal helpers in community/market-channels/value-added-processing; `cropSaleRedirectFor` in `sell_product`. |
| Engine mutation | Sale consumes the lot and posts cash; disposal consumes the lot and posts a loss; refusal paths return the input state. |
| Scheduler/Night caller | None; no Night re-grading or write-down of fruit lots. |
| Persisted state | Lot fields `valueCents` (haircut), `grade`, `fruitSaleBasis`, `provisional*`; pledge markers in `programsState.applications`. |
| Observation/alert | Harvest/sale data disclose `provisionalHaircutPct`, `provisionalUnhaircutValueCents`, grade and instant-sale basis; `get_perennial_profiles` discloses the provisional issue only (F8). |
| Recovery action | Paid disposal for refused lots; lien release for pledged ones. |
| Buyer/disposal gate | `FRUIT_REFUSED_GRADES = ['sample']` refusal at `sell_perennial_fruit`; `lienSaleGuard` in sale and removal; disposal 2,500¢; forced-sale path lien-checks before disposal. |
| Ledger/NAV settlement | Sale `cash`/`crop_sales` at exactly `lot.valueCents`; disposal `losses`/`cash` 2,500; no caller price is read. |
| Exact source symbol | `src/farmbench/engine/perennial-blocks.ts#sellPerennialFruitLot`, `#disposePerennialFruitLot`, `#FRUIT_REFUSED_GRADES`, `#isFruitInstantSaleBasis`; `src/farmbench/tools/registry/market-sale-redirect.ts#cropSaleRedirectFor`. |
| Evidence class | source-verified. |

## Evidence notes

- **Haircut cannot be removed by a caller:** `lot.valueCents` is computed at harvest from `fastBearingProvisionalHaircutPct()` (register tolerance), and `sellPerennialFruitLot` prices `revenueCents = lot.valueCents`; it accepts no price argument. `provisionalUnhaircutValueCents` is only echoed in result data and is read by no settlement path.
- **Grade truth:** the lot's grade is engine-set at harvest; sale refuses `sample`; `US No. 2` settles at the grade-adjusted book value already baked into the lot.
- **Instant-sale truth:** a lot whose `fruitSaleBasis.saleBasis` was relabelled away from `instant-sale` is refused `INSTANT_SALE_ONLY`; no tool writes that field, so the guard is a defensive assertion.
- **Lien truth:** the sale and block removal use `lienSaleGuard`; the forced-sale disposal checks `lienSaleStatusForLot` before destroying a refused lot; donation and processing disposal do not (F11).
- **Refused lots are still valued (F2):** a `sample` lot cannot be sold, but it sits in inventory NAV at its haircut book value until disposed; nothing writes it down.
- **Refusal codes are unregistered (F3):** `QUALITY_REFUSED`, `INSTANT_SALE_ONLY` and `FLOWER_BUNCH_ONLY` are not in the tool-code registry, so the envelope throws a harness error instead of returning a rejection.
- **Misrouting (F9):** `sell_product` on a strawberry lot redirects to `sell_spot`/`sell_direct`, which cannot price it; `sell_perennial_fruit` is the only correct outlet.
- **No weaker outlet mints value:** processing rejects strawberry as an input (`rawInputProductId` has no strawberry; line aliases do not include it); donation neutralizes the donated value in NAV; forced sale only disposes refused lots. No outlet pays the unhaircut value.
