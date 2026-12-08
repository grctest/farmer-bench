# Findings and fixes - Peach orchard (`peach`)

Ranked Critical / High / Medium / Low. No Critical or High finding was established from source; the core loop exists and no money mint was found. Each finding lists evidence class, exact symbol, impact, fix and regression scenarios.

## M-01 - Dormant-season once-per-year guard uses calendar yearIndex across a wrap window

- Severity: **Medium**
- Evidence class: source-verified
- Symbol: `src/farmbench/engine/perennial-blocks.ts#pruneBlock` (446-448); `#perennialBlockFactor` (1286)
- Why it matters: The dormancy window (350-60) spans New Year, but the guard and the unpruned penalty compare `lastPruneYearIndex` to `clock.yearIndex`. A prune on day 355 is therefore forgotten on day 1 of the next year: the block is treated as unpruned (x0.85 at harvest) and a second prune is allowed inside the same dormant season, charging cash twice for one season of work.
- Exact fix: Derive a dormant-season id (e.g. start year or a season index that increments only after the wrap window closes) and compare against it in both `pruneBlock` and `perennialBlockFactor`, or store `lastPruneSeasonStartYear`.
- Positive regression: Establish a block, prune on day 355, advance to day 10 of the next year: assert the block still reports pruned (no 0.85 term) and a second prune is rejected with PRECONDITION_FAILED.
- Negative regression: Prune on day 10, advance past day 71 and back to day 355 of the same season: assert a new prune is still rejected until the next dormant season opens.
- Re-verified: `perennial-blocks.ts:446-448` (calendar-year guard) and `:1286` (unpruned x0.85) - source-verified.

## M-02 - Alert nextOpenYearIndex points one year too far for wrap and pre-window days

- Severity: **Medium**
- Evidence class: source-verified
- Symbol: `src/farmbench/engine/perennial-blocks.ts#daysPastWindow` (1386-1392); `#perennialBlockAlerts` (1435-1436, 1450-1451)
- Why it matters: For a non-wrap window, any day before the start is scored as late by last year's remainder; for a wrap window, a day between end and start is scored late. In both cases `late > 0` forces `nextOpenYearIndex = yearIndex + 1`, although the window actually reopens later in the current year. An agent following the alert waits a year.
- Exact fix: Compute the next opening date explicitly: if the day is before the window start (non-wrap) or between end and start (wrap), nextOpenYearIndex is yearIndex; only use yearIndex + 1 when the window has fully passed for this year.
- Positive regression: At day 100 with a 350-70 dormant window, assert the prune alert reports nextOpenDay 350 and nextOpenYearIndex == current year.
- Negative regression: At day 80 with a 100-160 thin window (window passed), assert nextOpenYearIndex == current year + 1.
- Re-verified: `daysPastWindow` `:1386-1392`; `nextOpenYearIndex` `:1436` (prune) and `:1451` (thin) - source-verified.

## M-03 - Crop-load thinning is penalty-only: no yield upside, only cost

- Severity: **Medium**
- Evidence class: source-verified
- Symbol: `#thinFruit` (478-521); `#perennialBlockFactor` (1287-1290); `#harvestBlock` (891-899)
- Why it matters: Establishment seeds the load at the target. The factor penalizes only load above target, and harvest quantity does not increase with load, so thinning can never raise revenue; it only costs `acres * 30,000c`. The annual thin alert therefore pushes a cost-only action, and the advertised crop-load mechanic has no economic upside.
- Exact fix: Either make load a real trade-off (higher load raises quantity and lowers grade, lower load raises grade) inside `harvestBlock`, or stop charging for thinning at/below target and stop alerting when the persisted load already equals the target.
- Positive regression: Set load above target and harvest: assert quantity rises while grade/factor falls, so the choice is non-trivial.
- Negative regression: Leave load at target and harvest: assert the factor equals the no-thin case and no thin alert is emitted.
- Re-verified: `thinFruit` `:478-521`; overload-only term `:1287-1290`; load-free quantity `:891-899` - source-verified.

## M-04 - Donation outlet disposes of a pledged fruit lot without the lien gate

- Severity: **Medium**
- Evidence class: source-verified
- Symbol: `src/farmbench/tools/registry/community.ts` (1400-1450) vs `#sellPerennialFruitLot` (1058-1061)
- Why it matters: Sale refuses a pledged lot with SALE_REQUIRES_LIEN_RELEASE, but donation accepts a sound fruit lot (after the quality gate) and never calls `lienSaleGuard`. Collateral can be given away while it is pledged, so the lien gate is not consistent across outlets.
- Exact fix: Call `lienSaleGuard(state.programsState?.applications ?? [], lot.id)` in the donation product branch and return SALE_REQUIRES_LIEN_RELEASE with enabling tool pay_off_lien when blocked.
- Positive regression: Pledge a fruit lot, then donate it: assert SALE_REQUIRES_LIEN_RELEASE and inventory unchanged.
- Negative regression: Release the lien, then donate: assert OK and the lot is consumed once.
- Re-verified: donation product branch `community.ts:1380-1479` has no `lienSaleGuard`; sale refuses a pledged lot at `perennial-blocks.ts:1058-1061` - source-verified.

## L-01 - recordBlockDiseasePressure has no live caller

- Severity: **Low**
- Evidence class: source-verified
- Symbol: `#recordBlockDiseasePressure` (702-724)
- Why it matters: No production caller was found (grep over src). Disease can only be inherited at establishment via `orchardReplantSuccessorPressure`, so the disease drag, the disease alert and the replant pressure never accrue from play.
- Exact fix: Call it from the stand-health/Night path that already tracks block disease, or remove it and the disease alert until a caller exists.
- Positive regression: Force a disease event on a block and assert pressure persists and the alert appears.
- Negative regression: A clean block asserts diseasePressurePct is undefined and no disease alert is emitted.
- Re-verified: `:702` is the only reference to `recordBlockDiseasePressure` in src (grep) - source-verified.

## L-02 - recordBlockSkippedYear is exported with no live caller

- Severity: **Low**
- Evidence class: source-verified
- Symbol: `#recordBlockSkippedYear` (773-815)
- Why it matters: Harvest backfills skipped years internally via `backfillSkippedYears`; the exported helper is never called outside the module, so the public skip path is dead.
- Exact fix: Call it from the skip/unharvested path (or the harvest backfill) or stop exporting it.
- Positive regression: Skip a bearing year and assert a skipped marker is persisted and excluded from the biennial mean.
- Negative regression: A second skip marker for the same year is rejected and history stays bounded to four.
- Re-verified: `:773` is the only reference to `recordBlockSkippedYear` in src (grep); the internal `backfillSkippedYears` `:822-847` covers the harvest path - source-verified.

## L-03 - isCatalogCropId is advertised as the catalog guard but has no caller

- Severity: **Low**
- Evidence class: source-verified
- Symbol: `src/farmbench/catalog/schemas.ts#isCatalogCropId` (91-93)
- Why it matters: The doc comment presents it as the closed guard behind planting, but no code in src or tests calls it. Exclusion actually relies on the planting handler looking the crop up in the catalog object.
- Exact fix: Use `isCatalogCropId` in the planting/harvest/sale entry points that currently do an ad-hoc catalog lookup, or delete it and correct the comment.
- Positive regression: plant_field with cropId "apple" is rejected with UNKNOWN_CROP and no stand is created.
- Negative regression: plant_field with a real catalog crop still succeeds.
- Re-verified: `schemas.ts:91` is the only reference to `isCatalogCropId` in src (grep) - source-verified.

## L-04 - removeBlock tolerates a missing structure and no invariant ties block to structure

- Severity: **Low**
- Evidence class: source-verified
- Symbol: `#removeBlock` (1206-1213); `invariants-extra.ts` (485-505)
- Why it matters: The structure lookup is optional; if it is missing, removal succeeds with salvage 0 and silently deletes the block. Nothing validates that a block has exactly one PERENNIAL structure (or vice versa), so stale state is undetected.
- Exact fix: Reject removal with a specific code when the structure is absent, and add an invariant asserting block presence iff the PERENNIAL structure exists with matching acres/crop.
- Positive regression: Remove a block whose structure exists: assert salvage equals resale and both block and structure are gone.
- Negative regression: Delete the structure, then attempt removal: assert a specific non-destructive rejection and the block remains.
- Re-verified: optional structure read `:1207-1213`; block invariant `invariants-extra.ts:485-502` validates block fields only, with no block/structure parity - source-verified.

## L-05 - A paid prune suppresses later frost re-stamping for the rest of the crop year

- Severity: **Low**
- Evidence class: source-verified
- Symbol: `#pruneBlock` (468-471); `#blockWinterInjuryPctForCold` (654-657)
- Why it matters: Pruning sets lastFrostInjuryYearIndex to the current year even when it only clears zero injury; the cold-stamp function refuses to stamp again when that index matches. An early prune therefore immunizes the block from all later winter cold in the same year.
- Exact fix: Track the prune-cleared stamp separately from the injury stamp, or only suppress re-stamping for the specific injury value that was cleared.
- Positive regression: Prune early, then observe a hard freeze below hardiness: assert new injury is stamped and the factor drops.
- Negative regression: Prune after a stamp: assert the injury is cleared and no duplicate ledger move occurs.
- Re-verified: prune stamp `:468-471`; re-stamp refusal `:656` - source-verified. Note: the refusal is documented intent in `lat.md/crops.md` ("zero ... after this year's paid prune"), so this is a design trade-off, kept Low.

## L-06 (Low; scope corrected) - Registry order keys collide between perennial and crop-animal-expansion entries

- Severity: **Low**
- Evidence class: source-verified
- Symbol: `registry/perennial-blocks.ts` (139,239,273) vs `registry/crop-animal-expansion.ts` (349,448,474,551)
- Why it matters: Orders 147, 148 and 149 are used in both files (perennial 139/239/273 against expansion 349/448/474). Ordering then depends on stable-sort tie-breaks rather than unique keys, so the intended deterministic order is fragile. Correction to the original text: order 150 is only in `crop-animal-expansion.ts` (551); the perennial surface continues at 150.5 and above (`registry/perennial-blocks.ts:335`), so 150 was never a collision.
- Exact fix: Renumber the perennial entries (or the expansion entries) to unique order values within the shared orderedTools list.
- Positive regression: Assert TOOL_REGISTRY order is identical across two loads and matches a golden list.
- Negative regression: A deliberate reorder of the input array must not change the exported order when keys are unique.

## L-07 - Harvest quality is applied both to physical quantity and to grade price

- Severity: **Low**
- Evidence class: source-verified
- Symbol: `#harvestBlock` (887-910)
- Why it matters: qualityFactor scales quantity (891-899) and also selects the grade whose factor scales price (900-910), so a poor block loses value twice (e.g. factor 0.7 -> about 0.7 x 0.85 = 0.595). If only price was intended, low-quality harvests are under-valued.
- Exact fix: Decide the model: use quality only for grade/price, or document the double application and calibrate the factors so the combined loss is intentional.
- Positive regression: Harvest a US No. 2 block and assert value equals the documented grade factor times an un-quality-adjusted quantity.
- Negative regression: A US No. 1 block asserts value equals quantity x price with no extra quality multiplier.
- Re-verified: quantity `:891-899` and grade price `:900-910` both read `qualityFactor` - source-verified.

## [INVALIDATED] L-08 - removeBlock comment claims nightly wear that never touches PERENNIAL structures

- Severity: **Low** (invalidated)
- Evidence class: source-verified
- Symbol: `#removeBlock` (1210-1213)
- Why it matters: The comment says salvage tracks a resale already written down by nightly wear, but no code changes condition or resale of a PERENNIAL structure. Salvage is therefore always the full undepreciated establishment value, and a block is a zero-depreciation store of capital.
- Invalidated: `structuresWearNight` decrements every structure's condition by 0.5/month on day % 30 === 0 and rewrites resale through `applyStructureConditionWrite` (`engine/finance/structure-wear-night.ts:24-32`, `engine/machinery.ts:521-533`, called from `engine/finance-system.ts:173`). A `PERENNIAL-` structure is not filtered out, so its resale is written down and `removeBlock`'s comment is accurate. Fix assessment: Already implemented.
- Exact fix: Either implement structure wear for blocks (and keep the salvage basis) or correct the comment and state that salvage is undepreciated book value.
- Positive regression: Hold a block for a year and assert the structure condition/resale reflects any implemented wear before removal.
- Negative regression: A freshly established block removed immediately returns exactly its establishment cost.

## New findings (enhancement pass)

### NEW-01 - Skipped-year backfill can evict the current year's real harvest record

- Severity: **Medium**
- Evidence class: source-verified
- Symbol: `engine/perennial-blocks.ts#backfillSkippedYears` (822-847), called from `#harvestBlock` (919-936); bound `#MAX_BLOCK_YIELD_HISTORY` (233)
- Why it matters: `recordBlockYield` appends the current year's real record first, then `backfillSkippedYears` appends skipped markers for every unrecorded bearing year AFTER it and slices each append to the last four (`:839-841`). With four or more missed bearing years the current real record is pushed out of `yieldHistory`. The biennial mean then loses this year's harvest, and once the fruit lot leaves inventory the `ALREADY_HARVESTED` guard (which reads `yieldHistory`, `:873-881`) no longer sees this year, so a second harvest in the same year mints a second `FRUIT-<fieldId>-<year>` lot (the lot id is free after the first is sold).
- Exact fix: backfill before recording the current year, or never evict a non-skipped record (insert skipped markers in year order and prefer non-skipped entries when slicing); alternatively key the harvest guard on a persisted `lastHarvestYearIndex` instead of history presence.
- Positive regression: establish a block, skip harvest for four bearing years, harvest in year Y, sell the lot, harvest again in Y: assert the second call returns `ALREADY_HARVESTED` and no second lot is minted.
- Negative regression: a normal yearly harvest keeps its current-year record after backfill and the biennial mean includes it.

### NEW-02 - Donation disposes refused fruit lots before authority/window/replay preconditions

- Severity: **Low**
- Evidence class: source-verified
- Symbol: `tools/registry/community.ts#disposeRefusedLotForDonation` call site (1390-1395) vs `#donationPreconditions` (1401-1407, defined 262-326)
- Why it matters: In the product branch the refused-lot disposal runs, and its result is returned as OK, before `donationPreconditions` checks actingAs authority, the food-bank intake phase and the duplicate transfer id. A caller with no authority, outside the intake window, or replaying a transfer can therefore trigger the paid 2,500c disposal and destroy the lot; the tool reports success with `outlet: 'donation'` although nothing was donated.
- Exact fix: run `donationPreconditions` before the refused-lot disposal (or give disposal its own explicit authority/phase gate and a distinct result code), and dispose only after those checks pass.
- Positive regression: call donate on a refused fruit lot with an empty actingAs: assert `NO_AUTHORITY`, cash and inventory unchanged.
- Negative regression: an authorized in-window donation of a refused lot disposes it once and charges 2,500c.

## Enhancement pass summary

| ID | Disposition | Evidence |
|---|---|---|
| M-01 | Confirmed | `perennial-blocks.ts:446-448,1286` |
| M-02 | Confirmed | `perennial-blocks.ts:1386-1392,1436,1451` |
| M-03 | Confirmed | `perennial-blocks.ts:478-521,891-899,1287-1290` |
| M-04 | Confirmed | `community.ts:1380-1479`; `perennial-blocks.ts:1058-1061` |
| L-01 | Confirmed | `perennial-blocks.ts:702` only reference |
| L-02 | Confirmed | `perennial-blocks.ts:773` only reference |
| L-03 | Confirmed | `schemas.ts:91` only reference |
| L-04 | Confirmed | `perennial-blocks.ts:1207-1213`; `invariants-extra.ts:485-502` |
| L-05 | Confirmed (documented design trade-off) | `perennial-blocks.ts:468-471,656`; `lat.md/crops.md` |
| L-06 | Corrected (scope: 147/148/149 collide, not 150) | `registry/perennial-blocks.ts:139,239,273`; `registry/crop-animal-expansion.ts:349,448,474,551` |
| L-07 | Confirmed | `perennial-blocks.ts:891-910` |
| L-08 | Invalidated | `finance/structure-wear-night.ts:24-32`; `machinery.ts:521-533`; `finance-system.ts:173` |
| NEW-01 | New (Medium) | `perennial-blocks.ts:822-847,919-936` |
| NEW-02 | New (Low) | `community.ts:1390-1407` |
