# Findings and fixes — Aquaculture / fish-pond farmer (re-run)

**Re-run metadata:** Fully re-derived from current source at `b170effb` (2026-11-28). The prior table (`265dcc16`, re-run `b22a8a34`) was re-verified symbol-by-symbol; **both open gaps still reproduce**. Regression scenarios are **proposed, not executed**. Evidence **source-verified** unless labelled otherwise.

| ID | Severity | Stage | Grounded finding (current source) | Exact current source path / symbol | Evidence | Exact proposed fix | Positive regression (proposed) | Negative regression (proposed) |
|---|---|---|---|---|---|---|---|---|
| F14-04 | Medium | 6 | `sell_fish` reads `lotId` but uses it only for `lienSaleGuard` (`crop-animal-expansion.ts:607-611`); it calls `sellFish(state, quantityLb, clock)` (619-623), which filters fish lots and consumes them in inventory order (`animal-enterprises.ts:984-1046`). A caller naming a low/high-value lot can be filled from a different lot, so grade/value proration does not follow the requested id. | `src/farmbench/tools/registry/crop-animal-expansion.ts#cropAnimalExpansionToolEntries:600-631`; `src/farmbench/engine/animal-enterprises.ts#sellFish:976-1069` | source-verified | Thread requested `lotId` into `sellFish` as optional arg; when present select only that lot, reject `NO_SUCH_LOT`/`INSUFFICIENT_INVENTORY` when absent/short, and apply lien guard to the same id. | Sell from a specified grade-A fish lot; assert exactly that lot's quantity/value are consumed and cash matches its prorated price. | Request nonexistent or pledged `lotId`; assert `NO_SUCH_LOT` or `SALE_REQUIRES_LIEN_RELEASE` with unchanged inventory and ledger. |
| F14-07 | Low | 5 | Harvest maturity gate is `status.growthDays <= 0` (`animal-enterprises.ts:815`), not the published 120-day `FISH_GROWTH_DAYS` (line 48). After one growth day a pond yields a saleable lot with immature grade downgrade (B/C at 826-835) instead of a `NOT_READY` rejection. | `src/farmbench/engine/animal-enterprises.ts#harvestFishPond:773-848` / `#FISH_GROWTH_DAYS:48` | source-verified | Enforce `growthDays >= FISH_GROWTH_DAYS` for the advertised maturity gate, or document early harvest as a deliberate grade-discounted option in the tool description and observation (engine already applies B/C downgrade). | Harvest at exactly 120 growth days; assert grade A and full 1.5 lb/fingerling quantity. | Harvest after one growth day; assert either `NOT_READY` or a disclosed immature grade with reduced quantity/value. |

## Re-statused prior findings

- **F14-01 — FIXED (re-verified).** `buildFishPond` checks `parcel.tenure !== 'owned'` → `FIELD_NOT_OWNED` with `enablingTool: 'buy_land'` (`animal-enterprises.ts:627-631`).
- **F14-02 — FIXED (re-verified).** Work-order codes `WORK_ORDER_REQUIRED`/`WORK_ORDER_NOT_ACTIVE` with registered enabling tools (`harvestFishPond:795-813`); no stale `start_fish_harvest_work_order` string.
- **F14-03 — FIXED (re-verified).** Auto-booked `proposed` order, `QUEUED` + `activate_work_order`; active/field/crew checks in `harvestFishPond`.
- **F14-05 — FIXED (re-verified).** `fishProvisionalPrice` resolves `fish-cents-per-lb` from `PROVISIONAL_REGISTER`, tags `source: 'catalog'`; used in harvest valuation and status.
- **F14-06 — FIXED (re-verified).** `advance_aquaculture_night` is a read-only preview (`previewOnly: true`, `crop-animal-expansion.ts:701-712`); canonical tick owns growth.
- **F14-04 — STILL OPEN (source-verified).** Handler at `crop-animal-expansion.ts:605-630` still ignores `lotId` for selection.
- **F14-07 — STILL OPEN (source-verified).** `harvestFishPond:815` still gates on `growthDays <= 0`.

## Now-fixed items (resolved since earlier audits, re-verified current)

- F14-01, F14-02, F14-03, F14-05, F14-06 — all fixed and re-verified. **source-verified.**
- No previously-open finding was resolved by commits after the prior audit. **source-verified.**
