# Stage 3 - Grazing (graze_cover_crop)

Verdict: **Not functional** - the grazing path mints feed value and manure. Evidence class: **source-verified**; runtime not re-probed.

## Evidence matrix

| Gate | Result | Evidence |
|---|---|---|
| Exposed | pass | `graze_cover_crop {fieldId, herdId, days}` registered once, phase `M/A/E`. |
| Reachable | pass | Requires an active companion or whole-field `cover_mix` stand, a ruminant herd with head, standing forage above 800 kg/ha, a 21-day rest, and cash. |
| Executed | pass | `src/farmbench/engine/intercropping.ts#grazeCoverCrop` runs `checkRotation`, `grazePaddock`, `restPaddockGrowth` and posts a labour cost. |
| Effective | **fail** | After removing forage from the field, the same call **adds** `addedFeedKg = consumedKgHa × areaHa` to `herd.feedReserveKg`, adds `addedFeedKg × NOMINAL_FEED_VALUE_CENTS_PER_KG` to `feedReserveValueCents`, and adds `manureKgHa × areaHa` to `herd.manureKg`. The labour charge is `consumedKgHa × 0.4` cents while the feed credit is 30 cents/kg × hectares. For a 40-acre field (16.2 ha) consuming 1,000 kg/ha: cost 400 cents, feed value 486,000 cents, plus manure credited both to the field N (2% of manure) and to the herd. The herd neither eats the reserve down nor loses head condition for it.
| Observable / recoverable | pass | Overgrazing, parasite load and residual are reported; a rest violation is refused with the enabling tool.
| Settled / durable | **fail** | The minted `feedReserveValueCents` and `manureKg` persist across ticks and are counted by `computeNav` (herd value/reserves).
| Repeatable / economical | **fail** | Repeating the bout after 21 days mints again; the record cap (8) is the only brake.

## Trace

- Tool: `graze_cover_crop`.
- Handler: `intercroppingToolEntries`.
- Engine: `grazeCoverCrop`, `grazePaddock`, `checkRotation`, `restPaddockGrowth`, `applyNutrients`.
- Constants: `FORAGE_KG_PER_HEAD_DAY = 25`, `MANURE_KG_PER_HEAD_DAY = 12`, `NOMINAL_FEED_VALUE_CENTS_PER_KG = 30`, `PADDOCK_REST_DAYS_REQUIRED`, `RESIDUAL_AFTER_GRAZE_CM`.
- Persisted state: `field.intercrop.grazing`, `coverGrazingPaddock`, herd reserves.
- Ledger/NAV: 0.4 c/kg/ha labour debit versus 30 c/kg feed-value credit.
- Exact symbols as above.

## Notes

F-60-01 in findings-and-fixes.md (Critical, money mint).
