# Findings and fixes — Aquaculture/fish-pond farmer

Severity-ranked, re-derived from current source. Regression scenarios are proposed, not executed.
Evidence is **source-verified** unless labelled otherwise.

| ID | Severity | Stage | Grounded finding | Exact current source path / symbol | Exact proposed fix | Positive regression (proposed) | Negative regression (proposed) |
|---|---|---|---|---|---|---|---|
| F14-04 | Medium | 6 | `sell_fish` accepts `lotId` but uses it only for `lienSaleGuard`; it calls `sellFish(state, quantityLb, clock)`, which filters fish lots and consumes them in inventory order. A caller naming a low-value or high-value lot can be filled from a different lot, so grade/value proration does not follow the requested id. | src/farmbench/tools/registry/crop-animal-expansion.ts#cropAnimalExpansionToolEntries (sell_fish, lines 607-623); src/farmbench/engine/animal-enterprises.ts#sellFish (lines 973-1035) | Thread the requested `lotId` into `sellFish` as an optional argument; when present, select only that lot, reject `NO_SUCH_LOT`/`INSUFFICIENT_INVENTORY` when absent or short, and apply the lien guard to the same id. | Sell from a specified grade-A fish lot; assert exactly that lot's quantity and value are consumed and cash matches its prorated price. | Request a nonexistent or pledged `lotId`; assert `NO_SUCH_LOT` or `SALE_REQUIRES_LIEN_RELEASE` with unchanged inventory and ledger. |
| F14-07 | Low | 5 | The harvest maturity gate is `status.growthDays > 0`, not the published 120-day `FISH_GROWTH_DAYS` requirement; a pond harvested after one growth day yields a saleable lot with a grade downgrade instead of a `NOT_READY` rejection. | src/farmbench/engine/animal-enterprises.ts#harvestFishPond:811-832; src/farmbench/engine/animal-enterprises.ts#FISH_GROWTH_DAYS | Either enforce `growthDays >= FISH_GROWTH_DAYS` for the advertised maturity gate or document early harvest as a deliberate grade-discounted option in the tool description and observation. | Harvest at exactly 120 growth days; assert grade A and the full 1.5 lb/fingerling quantity. | Harvest after one growth day; assert either `NOT_READY` or a disclosed immature grade with a reduced quantity/value. |

## Re-statused prior findings

- **F14-01 — FIXED.** `buildFishPond` now checks `parcel.tenure !== 'owned'` and returns `FIELD_NOT_OWNED` with `enablingTool: 'buy_land'` (animal-enterprises.ts:621-630).
- **F14-02 — FIXED.** `harvestFishPond` now returns `WORK_ORDER_REQUIRED`/`WORK_ORDER_NOT_ACTIVE` with registered enabling tools `harvest_fish_pond`/`activate_work_order`; the stale `start_fish_harvest_work_order` string has no occurrence in current source.
- **F14-03 — FIXED.** `harvest_fish_pond` auto-books a `proposed` order and returns `QUEUED` with `activate_work_order`; `harvestFishPond` requires `status === 'active'`, field match, and a hired crew check exists in the handler.
- **F14-05 — FIXED.** `fishProvisionalPrice` resolves `fish-cents-per-lb` from `PROVISIONAL_REGISTER`; both harvest valuation and `get_fish_pond_status` call it.
- **F14-06 — FIXED.** `advance_aquaculture_night` is now `phase '*'`, `readOnly: true`, and returns `previewOnly: true`; growth is advanced by the canonical `aquaculture` tick system.
