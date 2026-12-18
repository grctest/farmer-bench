# Stage 6 - Animal mutation

**Question:** does the sale remove the correct animals from the correct species cohort?

## What the docs say

- [[livestock-systems#Weaning and young-stock sale]]: weaning tags a bounded set of age- and weight-eligible live head; processing transfers that premium into a sale lot; `removeHead` transfers processed head value into an inventory lot as `weanedPremiumCents`.
- [[livestock-systems#Movement, processing, and reportables]]: partial exits retire tracked animals and record their ids on the movement.
- [[livestock#Detail levels]]: per-head truth is authoritative where a detail table exists.

## What the code does

The product sale itself (`sellLivestockProduct`) removes **no** live head for `piglet` or `beef-calf`: `isMatchingCullProduct` is false because `CULL_PRODUCT_BY_SPECIES` maps swine -> `pork` and beef -> `cull-cow` (`src/farmbench/engine/animal-enterprises.ts:149-158`; check at `registry-livestock-sales.ts:1349-1388`). Head leaves only at `process_livestock` (`src/farmbench/tools/registry/animal-care.ts:1163`, order 92.5) via the private `removeHead` (`:222-261`) and `removeHeadAndValue` (`src/farmbench/engine/livestock-value.ts:160-268`):

- `weanedHeadProcessed = min(headCount, liveWeanedHead)` (`animal-care.ts:1218-1231`);
- wean eligibility is checked against `herd.daysSinceBirth` (or a weight-derived age fallback) and `herd.avgWeightKg` (`:1237-1257`);
- `removeHead(..., weanedHeadProcessed)` retires head and reduces `weanedHead` (`livestock-value.ts:225-260`);
- a sale movement is appended for the removed head (`animal-care.ts:1458-1485`).

The weaned tag is written by `weanFollowup` (`src/farmbench/tools/livestock/registry-livestock-followups.ts:1494-1595`) as `herd.weanedHead += weanedHead`. It reads `daysSinceBirth ?? 0` at `:1532` and `avgWeightKg ?? weightAtAgeKg(...)` at `:1533-1535`.

## Assessment

**Works:** processing removes head from the herd id the caller names, keeps book value and tracked individuals aligned (`removeHeadAndValue` throws on a broken balance), and records a movement. The sale gate runs before head or cash moves.

**Broken or missing for an AI agent:**
- **Age authority split (High, F1).** `weanFollowup` uses `daysSinceBirth ?? 0`; `process_livestock` uses a weight-derived age fallback. A cattle herd bought through `buy_livestock` has no `daysSinceBirth` (the purchase sets it only for species with a catalog `purchase_age_days`, swine at 180, or feedlot weight, or layer/broiler curve maturity; `registry-livestock-sales.ts:1949-1983`, `:2236`), and the Night tick only increments an existing value (`src/farmbench/engine/livestock-tick.ts:1035-1039`, `:1787-1789`). So `manage_livestock action:wean` on cattle fails on the normal purchase + automatic-calving path (only a manual assist-birth reset plus 180 more days can open it), while `process_livestock` can succeed once weight maps to age >= 180 (about 387 kg on the beef curve). The unit tests that cover the beef wean path inject `daysSinceBirth: 200` directly (`tests/unit/entity-readiness/animals-beef-cow-calf.test.ts:106-119`), so they do not exercise the live purchase path.
- **Herd-level wean gate (Medium, F2).** The gate ages/weighs the herd, not the newborn. A purchased swine herd (age 180) can wean on day 1, including head just born; a sow's litter is measured by the sow's age. Automatic Night calving does not reset `daysSinceBirth` (parturition rows are forecast-only, `src/farmbench/engine/livestock.ts:744-756`), while the manual `assist_birth`/`parturition` tools set `daysSinceBirth: 0` (`registry-livestock-husbandry.ts:877-883`, `:1538-1544`). The same herd therefore has different wean eligibility depending on how it calved.
- For cull-product sales, `herdIndex` is the first herd of the species with enough head, not the lot's source herd (`registry-livestock-sales.ts:1381-1388`); a positive requested head that cannot be matched silently becomes a product-only sale (`headRemoved = 0`, no ignored-args echo).

**Fix:** one shared age helper (`ageDaysForHerd` = `daysSinceBirth ?? ageFromWeightDays(avgWeightKg)`) used by both wean and process; reset/age newborn cohorts on every calving path; derive weaned head from individual/cohort records rather than the herd aggregate; and refuse (not silently drop) a requested head that cannot be removed.
