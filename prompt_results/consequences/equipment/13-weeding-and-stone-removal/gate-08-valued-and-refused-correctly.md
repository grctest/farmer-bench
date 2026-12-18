# Gate 8 - Valued and refused correctly

Whether every crop/storage outlet consumes the same stone/weed/grade truth and
no caller label or weaker outlet launders damaged output.

| Trace field | Evidence |
|---|---|
| Public tool/action and schema | `sell_spot`, `settle_elevator`, `sell_direct`, `sell_product`, `donate`, `store_grain`, `haul_load`, `process_harvest_lot`, `pledge_collateral`, `get_nav_breakdown`. |
| Registration/availability predicate | Market/storage/community/finance domains; each outlet's own unit and grade gate. |
| Handler | `markets-tool-sell-spot.ts`; `logistics.ts`; `markets-specialty.ts`; `market-channels.ts`; `community.ts#donate`; `storage.ts`; `lender.ts`; `observability.ts`. |
| Engine mutation | `market-sale-paths.ts#settledLotPriceInputs` and `#settledLotPriceCents` read one persisted lot; `lenderSaleGuard`; `lotConsumptionBlock`; `gradedLotSaleGate`/`finishedGoodSaleGate`. |
| Scheduler/Night caller | Sale handlers at `M/A/E`; Night settlement of deliveries. |
| Persisted state | Lot `grade`, `bruisePct`, `moisturePct`, `testWeight`, `valueCents`, `quantity`, quality record, lien status. |
| Observation/alert | Saleable-lot drawer quality factors and reasons; settlement ticket; storage status; collateral view. |
| Recovery action | Drying, grading, blending (warned), disposal, lien release. |
| Buyer/disposal gate | Stone dockage is already inside the lot's quantity/value; grade discounts and hard refusals then apply at every outlet; donation refuses unsound lots; collateral pledges a refused lot at zero. |
| Ledger/NAV settlement | One cash posting per ticket; lien guard before cash; NAV keeps the pledged lot at the same value (pledging does not revalue). |
| Exact source symbol | `src/farmbench/engine/market-sale-paths.ts#settledLotPriceCents`; `src/farmbench/engine/food-safety.ts#lotConsumptionBlock`; `src/farmbench/engine/lender.ts#lienSaleGuard`. |
| Evidence class | source-verified |

**Verdict: PASS.**

- Stone damage is consumed once at harvest: `stoneDockage` reduces harvested
  quantity and `gradingFactor` (which contains `stoneQualityFactor`) multiplies
  lot value; `bruisePct` is stamped and later consumed by storage and sale
  paths. Outlets afterwards price that same lot through
  `settledLotPriceCents`, so switching buyer cannot restore the lost value.
- Donation shares the consumption block; a gift is NAV-neutral because donated
  standing is neutralized in scoring.
- Lien and collateral paths read persisted pledge state; a pledged lot cannot be
  sold without a release, and pledging does not create a second NAV asset.
- Caller-supplied grade/price keys are ignored/echoed by the sale handlers.

Scope note: the stone-sensitivity sets cover potato, sugar beet, dry bean,
oats, barley, winter wheat, pumpkin, sunflower and canola - corn and soybean
receive no stone dockage at harvest even though they still pay rock-ingestion
damage. That is the published crop model, not a laundering path.
