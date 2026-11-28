# Findings and fixes — Aquaculture/fish-pond farmer

**Re-run metadata:** Re-derived from current source at commit `b22a8a34` (2026-11-28). The prior v6 table (commit `265dcc16`) was re-verified symbol-by-symbol; the only change to `animal-enterprises.ts` since was `pondWaterDeliveredL`, which does not touch `sellFish`/`harvestFishPond`. Regression scenarios are **proposed, not executed**. Evidence is **source-verified** unless labelled otherwise.

| ID | Severity | Stage | Grounded finding (current source) | Exact current source path / symbol | Evidence | Exact proposed fix | Positive regression (proposed) | Negative regression (proposed) |
|---|---|---|---|---|---|---|---|---|
| F14-04 | Medium | 6 | `sell_fish` accepts `lotId` but uses it only for `lienSaleGuard` (crop-animal-expansion.ts:607-611); it calls `sellFish(state, quantityLb, clock)` (619-623), which filters fish lots and consumes them in inventory order (animal-enterprises.ts:980-990). A caller naming a low- or high-value lot can be filled from a different lot, so grade/value proration does not follow the requested id. | src/farmbench/tools/registry/crop-animal-expansion.ts#cropAnimalExpansionToolEntries:600-630; src/farmbench/engine/animal-enterprises.ts#sellFish:976-1069 | source-verified | Thread the requested `lotId` into `sellFish` as an optional argument; when present select only that lot, reject `NO_SUCH_LOT`/`INSUFFICIENT_INVENTORY` when absent/short, and apply the lien guard to the same id. | Sell from a specified grade-A fish lot; assert exactly that lot's quantity/value are consumed and cash matches its prorated price. | Request a nonexistent or pledged `lotId`; assert `NO_SUCH_LOT` or `SALE_REQUIRES_LIEN_RELEASE` with unchanged inventory and ledger. |
| F14-07 | Low | 5 | The harvest maturity gate is `status.growthDays > 0`, not the published 120-day `FISH_GROWTH_DAYS` (harvestFishPond:811); after one growth day a pond yields a saleable lot with an immature grade downgrade (B/C) instead of a `NOT_READY` rejection. | src/farmbench/engine/animal-enterprises.ts#harvestFishPond:811-832; src/farmbench/engine/animal-enterprises.ts#FISH_GROWTH_DAYS:48 | source-verified | Enforce `growthDays >= FISH_GROWTH_DAYS` for the advertised maturity gate, or document early harvest as a deliberate grade-discounted option in the tool description and observation (the engine already applies a B/C downgrade). | Harvest at exactly 120 growth days; assert grade A and full 1.5 lb/fingerling quantity. | Harvest after one growth day; assert either `NOT_READY` or a disclosed immature grade with reduced quantity/value. |

## Re-statused prior findings

- **F14-01 — FIXED (re-verified).** `buildFishPond` checks `parcel.tenure !== 'owned'` → `FIELD_NOT_OWNED` with `enablingTool: 'buy_land'` (animal-enterprises.ts:627-630).
- **F14-02 — FIXED (re-verified).** Work-order codes `WORK_ORDER_REQUIRED`/`WORK_ORDER_NOT_ACTIVE` with registered enabling tools; no stale `start_fish_harvest_work_order` string.
- **F14-03 — FIXED (re-verified).** Auto-booked `proposed` order, `QUEUED` + `activate_work_order`; active/field/crew checks in `harvestFishPond`.
- **F14-05 — FIXED (re-verified).** `fishProvisionalPrice` resolves `fish-cents-per-lb` from `PROVISIONAL_REGISTER`, tags `source: 'catalog'`; live in harvest valuation and status.
- **F14-06 — FIXED (re-verified).** `advance_aquaculture_night` is read-only preview (`previewOnly: true`); canonical tick owns growth.
- **F14-04 — STILL OPEN (source-verified).** `sell_fish` handler at crop-animal-expansion.ts:605-630 still ignores `lotId` for selection.
- **F14-07 — STILL OPEN (source-verified).** `harvestFishPond:811` still gates on `growthDays <= 0`.

## Now-fixed items (resolved since earlier audits, re-verified current)

- F14-01, F14-02, F14-03, F14-05, F14-06 — all fixed and re-verified in current source. **source-verified.**
- New in `d65e9624`: drought-bounded unmetered pond water (`pondWaterDeliveredL`); a live-input strengthening, not a finding closure. **source-verified.**
