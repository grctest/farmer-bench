# Gate 8 — Valued and refused correctly

**Verdict: pass (with minor gaps).** Fish lots are graded at harvest from persisted health, sold only through `sell_fish`, and refused when dead, unpayable or pledged. There is no alternate premium outlet and no caller price.

## Trace tuple

| Field | Value |
|---|---|
| Public tool/action and schema | `sell_fish` (`quantityLb`), `harvest_fish_pond` (`pondId`, `workOrderId`) |
| Registration and availability predicate | `TOOL_REGISTRY`; `M/A/E`; no prerequisite |
| Handler | `crop-animal-expansion.ts#sell_fish`, `#harvest_fish_pond` |
| Engine mutation | `sellFish` (inventory + ledger); `harvestFishPond` (inventory + pond + work order) |
| Scheduler/Night caller | harvest order via `scheduler/index.ts` |
| Persisted state | `inventory[].valueCents`, `.grade`, `.quantity`; `ledger`; pond grade readout |
| Observation/alert | `fishOutletRefusalAlerts`; pond grade alert; status `estimatedHarvestLb` |
| Recovery action | `manage_fish_pond` care; `harvest_fish_pond`; `release_lien`/`pay_off_lien` |
| Buyer/disposal gate | `sell_fish` + `fishLienSaleGuard` (`lender.ts`) + `fishLotConsumptionBlock` (`food-safety.ts`) |
| Ledger/NAV settlement | cash / `livestock_sales`; inventory removed; NAV inventory drops |
| Exact source symbol | `animal-enterprises.ts#fishGrade`, `#harvestFishPond`, `#sellFish`, `#fishLotConsumptionBlock`; `lender.ts#fishLienSaleGuard`; `market-sale-paths.ts#settledLotPriceCents` |
| Evidence class | `source-verified` |

## Grade and price truth

- `fishGrade(healthPct)`: A >= 85, B >= 70, else C (`FISH_GRADE_HEALTH_THRESHOLDS`).
- `FISH_GRADE_MULTIPLIER`: A 1.1, B 1, C 0.85 - a **separate** table from `GRADE_MULTIPLIERS`/`GRADE_DISCOUNTS`.
- Harvest: `valueCents = round(quantityLb * 500 * multiplier[grade])`, where `quantityLb = round(survivors * 1.5 * growthFactor)` and `growthFactor = min(1, growthDays/120)`.
- Immature downgrade: `growthDays < 60 -> C`, `< 120 -> B`, capped at the health grade.
- Sale: `sellFish` prices each lot at `min(harvest book per-lb, 500 * multiplier[lot.grade])` via `settledLotPriceCents` with `grade: 'US No. 1'` (0 haircut). A caller cannot set grade or price.
- Price authority: `fishProvisionalPrice()` reads `PROVISIONAL_REGISTER` (`fish-cents-per-lb` = 500, `source: 'catalog'`); the literal 500 is only the fallback.

## Refusal matrix

| Trigger | Code | Where | State changed? |
|---|---|---|---|
| quantity not a positive integer | `INVALID_QUANTITY` | `sellFish` | no |
| quantity > available fish lb | `INSUFFICIENT_INVENTORY` | `sellFish` | no |
| any fish lot zero-quantity or `grade:'dead'` | `DEAD_FISH_NOT_SALEABLE` | `sellFish` | no (engine never mints such a lot - F-21) |
| pledged fish lot without release | `SALE_REQUIRES_LIEN_RELEASE` | `fishLienSaleGuard` in `sell_fish` + `sellFish` | no |
| lot hold / quarantine / unsound grade | `RESIDUE_HOLD_ACTIVE` / `UNSOUND_LOT` | `fishLotConsumptionBlock` | no |
| harvest without order | `WORK_ORDER_REQUIRED` | `harvestFishPond` | no |
| harvest with inactive/foreign order | `WORK_ORDER_NOT_ACTIVE` | `harvestFishPond` | no |
| harvest of unstocked pond | `POND_NOT_STOCKED` | `harvestFishPond` | no |
| harvest before any growth | `NOT_READY` | `harvestFishPond` | no |
| harvest with zero survivors | `NO_SURVIVORS` | `harvestFishPond` | no |
| out-of-season stock/harvest | `OUT_OF_SEASON` | `stockFishPond` / `harvestFishPond` | no |

## Anti-laundering

- `sell_product` on a fish lot redirects to `sell_spot` (dead crop outlet) - no cash, but wrong enabling path (F-14).
- `donate` consumes `lotConsumptionBlock` + `lotSettlementGuard`; grade C is a lawful donation, no cash minted; a crafted `dead` lot is not caught by `UNSOUND_LOT_GRADES` (F-21).
- `sell_structure` deletes a stocked pond without a fish gate (F-01) - the biggest bypass.
- `buyerChannelGate` is honey-only and deliberately not applied to fish.
- No fish catalog product exists, so `sell_spot`/`settle_elevator`/`sell_direct` cannot price fish.
- `fishLienSaleGuard` is the implemented fish buyer guard (not the honey gate).
