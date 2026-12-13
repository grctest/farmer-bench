# Gate 8 - Valued and refused correctly

Fish lots must consume the same grade, dead-stock and quantity truth at every
outlet; no premium relabel or weaker-outlet bypass.

## Complete trace tuple

| Element | Value |
|---|---|
| Public tool/action and schema | `sell_fish` (sole lawful fish outlet); `donate` for a generic lot; `harvest_fish_pond` |
| Registration/availability predicate | Fish lot in inventory; pond stocked |
| Handler | `sellFish`, `fishLotConsumptionBlock`, `fishLienSaleGuard`, donation handler |
| Engine mutation | Removes lot units, decrements lot value, posts revenue |
| Scheduler/Night caller | None (point of sale)
| Persisted state | Inventory lot quantity/value; ledger |
| Observation/alert | `fishOutletRefusalAlerts`; pond grade alert |
| Recovery action | Treat/care pond before harvest; no post-harvest cure |
| Buyer/disposal gate | `fishLienSaleGuard` -> `SALE_REQUIRES_LIEN_RELEASE`; `fishLotConsumptionBlock` -> `UNSOUND_LOT` for grade C; shared lot gate for held/contaminated lots; `DEAD_FISH_NOT_SALEABLE`, `INSUFFICIENT_INVENTORY`, `INVALID_QUANTITY` |
| Ledger/NAV settlement | `settledLotPriceCents` with `FISH_GRADE_MULTIPLIER`; cash/livestock_sales |
| Exact source symbol | `animal-enterprises.ts#sellFish` (:1554-1651), `#fishLotConsumptionBlock` (:1538-1551); `crop-animal-expansion.ts` :659-699 |
| Evidence class | source-verified |

## Assessment

**Partial.** Sale consumes the persisted lot grade and health at harvest, the lien guard is live at the tool, and a caller cannot relabel a lot at `sell_fish` (no grade/price argument). Gaps: a grade-C lot is refused at the only outlet and has no processing/donation/disposal path (F3); the refusal readout does not disclose a harvested grade-C lot (F2); and because the lot is priced from its book value per pound, a lot harvested at grade A is unaffected by later pond health (which is correct) but also cannot benefit from a later higher market quote.
