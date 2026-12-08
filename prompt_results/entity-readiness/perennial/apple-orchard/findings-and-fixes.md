# Findings and fixes - Apple orchard (`apple`)

Ranked Critical / High / Medium / Low. No Critical or High finding was established from source; the core loop exists and no money mint was found. Each finding lists evidence class, exact symbol, impact, fix and regression scenarios.

## M-01 - Dormant-season once-per-year guard uses calendar yearIndex across a wrap window

- Severity: **Medium**
- Evidence class: source-verified
- Symbol: `src/farmbench/engine/perennial-blocks.ts#pruneBlock` (446-448); `#perennialBlockFactor` (1286)
- Why it matters: The dormancy window (350-70) spans New Year, but the guard and the unpruned penalty compare `lastPruneYearIndex` to `clock.yearIndex`. A prune on day 355 is therefore forgotten on day 1 of the next year: the block is treated as unpruned (x0.85 at harvest) and a second prune is allowed inside the same dormant season, charging cash twice for one season of work.
- Exact fix: Derive a dormant-season id (e.g. start year or a season index that increments only after the wrap window closes) and compare against it in both `pruneBlock` and `perennialBlockFactor`, or store `lastPruneSeasonStartYear`.
- Positive regression: Establish a block, prune on day 355, advance to day 10 of the next year: assert the block still reports pruned (no 0.85 term) and a second prune is rejected with PRECONDITION_FAILED.
- Negative regression: Prune on day 10, advance past day 71 and back to day 355 of the same season: assert a new prune is still rejected until the next dormant season opens.
- Re-verified: `perennial-blocks.ts:443-448` (window + `lastPruneYearIndex === clock.yearIndex`) and `:1286` (same comparison drives the 0.85 factor) (source-verified).
- Cross-report: the cherry-orchard audit reports the same defect as CH-B; both reports should consume one shared fix.

## M-02 - Alert nextOpenYearIndex points one year too far for wrap and pre-window days

- Severity: **Medium**
- Evidence class: source-verified
- Symbol: `src/farmbench/engine/perennial-blocks.ts#daysPastWindow` (1386-1392); `#perennialBlockAlerts` (1435-1436, 1450-1451)
- Why it matters: For a non-wrap window, any day before the start is scored as late by last year's remainder; for a wrap window, a day between end and start is scored late. In both cases `late > 0` forces `nextOpenYearIndex = yearIndex + 1`, although the window actually reopens later in the current year. An agent following the alert waits a year.
- Exact fix: Compute the next opening date explicitly: if the day is before the window start (non-wrap) or between end and start (wrap), nextOpenYearIndex is yearIndex; only use yearIndex + 1 when the window has fully passed for this year.
- Positive regression: At day 100 with a 350-70 dormant window, assert the prune alert reports nextOpenDay 350 and nextOpenYearIndex == current year.
- Negative regression: At day 80 with a 100-160 thin window (window passed), assert nextOpenYearIndex == current year + 1.
- Re-verified: `perennial-blocks.ts:1386-1392` (`365 - end + day` for pre-start days) and `:1436,1451` (`late > 0 ? yearIndex + 1 : yearIndex`) (source-verified).

## M-03 - Crop-load thinning is penalty-only: no yield upside, only cost

- Severity: **Medium**
- Evidence class: source-verified
- Symbol: `#thinFruit` (478-521); `#perennialBlockFactor` (1287-1290); `#harvestBlock` (891-899)
- Why it matters: Establishment seeds the load at the target. The factor penalizes only load above target, and harvest quantity does not increase with load, so thinning can never raise revenue; it only costs `acres * 32,000c`. The annual thin alert therefore pushes a cost-only action, and the advertised crop-load mechanic has no economic upside.
- Exact fix: Either make load a real trade-off (higher load raises quantity and lowers grade, lower load raises grade) inside `harvestBlock`, or stop charging for thinning at/below target and stop alerting when the persisted load already equals the target.
- Positive regression: Set load above target and harvest: assert quantity rises while grade/factor falls, so the choice is non-trivial.
- Negative regression: Leave load at target and harvest: assert the factor equals the no-thin case and no thin alert is emitted.
- Re-verified: `establishBlock:375` seeds `cropLoadPct = target`; `perennialBlockFactor:1287-1290` penalizes only `load > target`; `harvestBlock:891-899` has no load term (source-verified).

## M-04 - Donation outlet disposes of a pledged fruit lot without the lien gate

- Severity: **Medium**
- Evidence class: source-verified
- Symbol: `src/farmbench/tools/registry/community.ts` (1400-1450) vs `#sellPerennialFruitLot` (1058-1061)
- Why it matters: Sale refuses a pledged lot with SALE_REQUIRES_LIEN_RELEASE, but donation accepts a sound fruit lot (after the quality gate) and never calls `lienSaleGuard`. Collateral can be given away while it is pledged, so the lien gate is not consistent across outlets.
- Exact fix: Call `lienSaleGuard(state.programsState?.applications ?? [], lot.id)` in the donation product branch and return SALE_REQUIRES_LIEN_RELEASE with enabling tool pay_off_lien when blocked.
- Positive regression: Pledge a fruit lot, then donate it: assert SALE_REQUIRES_LIEN_RELEASE and inventory unchanged.
- Negative regression: Release the lien, then donate: assert OK and the lot is consumed once.
- Re-verified: the donation product branch (`community.ts:1390-1462`) still has no lien check while `sellPerennialFruitLot` does (`perennial-blocks.ts:1058-1061`) (source-verified).
- Improved fix: the refused-grade disposal branch (`community.ts:1390-1395`) runs before any lien consideration; decide explicitly whether a pledged refused lot may be disposed at a loss, and otherwise place the lien guard before disposal too.

## L-01 - recordBlockDiseasePressure has no live caller

- Severity: **Low**
- Evidence class: source-verified
- Symbol: `#recordBlockDiseasePressure` (702-724)
- Why it matters: No production caller was found (grep over src). Disease can only be inherited at establishment via `orchardReplantSuccessorPressure`, so the disease drag, the disease alert and the replant pressure never accrue from play.
- Exact fix: Call it from the stand-health/Night path that already tracks block disease, or remove it and the disease alert until a caller exists.
- Positive regression: Force a disease event on a block and assert pressure persists and the alert appears.
- Negative regression: A clean block asserts diseasePressurePct is undefined and no disease alert is emitted.
- Re-verified: grep over `src` finds only the definition (`perennial-blocks.ts:702`); `lat.md/crops.md:95` describes it as if it persisted pressure (source-verified).

## L-02 - recordBlockSkippedYear is exported with no live caller

- Severity: **Low**
- Evidence class: source-verified
- Symbol: `#recordBlockSkippedYear` (773-815)
- Why it matters: Harvest backfills skipped years internally via `backfillSkippedYears`; the exported helper is never called outside the module, so the public skip path is dead.
- Exact fix: Call it from the skip/unharvested path (or the harvest backfill) or stop exporting it.
- Positive regression: Skip a bearing year and assert a skipped marker is persisted and excluded from the biennial mean.
- Negative regression: A second skip marker for the same year is rejected and history stays bounded to four.
- Re-verified: grep over `src` finds only the definition (`perennial-blocks.ts:773`); `lat.md/crops.md:93` still presents it as the skipped-year persistence path (source-verified).

## L-03 - isCatalogCropId is advertised as the catalog guard but has no caller

- Severity: **Low**
- Evidence class: source-verified
- Symbol: `src/farmbench/catalog/schemas.ts#isCatalogCropId` (91-93)
- Why it matters: The doc comment presents it as the closed guard behind planting, but no code in src or tests calls it. Exclusion actually relies on the planting handler looking the crop up in the catalog object.
- Exact fix: Use `isCatalogCropId` in the planting/harvest/sale entry points that currently do an ad-hoc catalog lookup, or delete it and correct the comment.
- Positive regression: plant_field with cropId "apple" is rejected with UNKNOWN_CROP and no stand is created.
- Negative regression: plant_field with a real catalog crop still succeeds.
- Re-verified: grep over `src` and `tests` finds only the definition (`catalog/schemas.ts:91`); `CROP_IDS` (`:43-61`) contains no orchard id and `plant_field` rejects block fields (`registry/field-work.ts:291-301`) (source-verified).

## L-04 - removeBlock tolerates a missing structure and no invariant ties block to structure

- Severity: **Low**
- Evidence class: source-verified
- Symbol: `#removeBlock` (1206-1213); `invariants-extra.ts` (485-505)
- Why it matters: The structure lookup is optional; if it is missing, removal succeeds with salvage 0 and silently deletes the block. Nothing validates that a block has exactly one PERENNIAL structure (or vice versa), so stale state is undetected.
- Exact fix: Reject removal with a specific code when the structure is absent, and add an invariant asserting block presence iff the PERENNIAL structure exists with matching acres/crop.
- Positive regression: Remove a block whose structure exists: assert salvage equals resale and both block and structure are gone.
- Negative regression: Delete the structure, then attempt removal: assert a specific non-destructive rejection and the block remains.
- Re-verified: `removeBlock:1207-1213` uses `structure?.resaleValueCents ?? 0`; `invariants-extra.ts:485-502` validates block fields only, with no structure linkage (source-verified).

## L-05 - A paid prune suppresses later frost re-stamping for the rest of the crop year

- Severity: **Low**
- Evidence class: source-verified
- Symbol: `#pruneBlock` (468-471); `#blockWinterInjuryPctForCold` (654-657)
- Why it matters: Pruning sets lastFrostInjuryYearIndex to the current year even when it only clears zero injury; the cold-stamp function refuses to stamp again when that index matches. An early prune therefore immunizes the block from all later winter cold in the same year.
- Exact fix: Track the prune-cleared stamp separately from the injury stamp, or only suppress re-stamping for the specific injury value that was cleared.
- Positive regression: Prune early, then observe a hard freeze below hardiness: assert new injury is stamped and the factor drops.
- Negative regression: Prune after a stamp: assert the injury is cleared and no duplicate ledger move occurs.
- Re-verified: `pruneBlock:468-471` writes `lastFrostInjuryYearIndex`; `blockWinterInjuryPctForCold:656` returns 0 on the year match (source-verified).

## L-06 (Low; scope corrected: 147-149 collide, 150 does not) - Registry order keys collide between perennial and crop-animal-expansion entries

- Severity: **Low**
- Evidence class: source-verified
- Symbol: `registry/perennial-blocks.ts` (139,239,273) vs `registry/crop-animal-expansion.ts` (349,448,474,551)
- Why it matters: Orders 147, 148, 149 and 150 are used in both files. Ordering then depends on stable-sort tie-breaks rather than unique keys, so the intended deterministic order is fragile.
- Exact fix: Renumber the perennial entries (or the expansion entries) to unique order values within the shared orderedTools list.
- Positive regression: Assert TOOL_REGISTRY order is identical across two loads and matches a golden list.
- Negative regression: A deliberate reorder of the input array must not change the exported order when keys are unique.
- Corrected: only 147/148/149 are duplicated (`perennial-blocks.ts:139,239,273`; `crop-animal-expansion.ts:349,448,474`); 150 exists only in the expansion file (`:551`) - the perennial tools use fractions above 150 (`150.5`-`150.85`). The defect stands, its scope is three orders, not four.

## L-07 - Harvest quality is applied both to physical quantity and to grade price

- Severity: **Low**
- Evidence class: source-verified
- Symbol: `#harvestBlock` (887-910)
- Why it matters: qualityFactor scales quantity (891-899) and also selects the grade whose factor scales price (900-910), so a poor block loses value twice (e.g. factor 0.7 -> about 0.7 x 0.85 = 0.595). If only price was intended, low-quality harvests are under-valued.
- Exact fix: Decide the model: use quality only for grade/price, or document the double application and calibrate the factors so the combined loss is intentional.
- Positive regression: Harvest a US No. 2 block and assert value equals the documented grade factor times an un-quality-adjusted quantity.
- Negative regression: A US No. 1 block asserts value equals quantity x price with no extra quality multiplier.
- Re-verified: `harvestBlock:891-910` (source-verified).

## [INVALIDATED] L-08 - removeBlock comment claims nightly wear that never touches PERENNIAL structures

- Severity: **Low**
- Evidence class: source-verified
- Symbol: `#removeBlock` (1210-1213)
- Why it matters: The comment says salvage tracks a resale already written down by nightly wear, but no code changes condition or resale of a PERENNIAL structure. Salvage is therefore always the full undepreciated establishment value, and a block is a zero-depreciation store of capital.
- Exact fix: Either implement structure wear for blocks (and keep the salvage basis) or correct the comment and state that salvage is undepreciated book value.
- Positive regression: Hold a block for a year and assert the structure condition/resale reflects any implemented wear before removal.
- Negative regression: A freshly established block removed immediately returns exactly its establishment cost.
- Invalidated: `structuresWearNight` wears **every** entry in `state.structures`, including `PERENNIAL-<fieldId>`, by 0.5 condition per 30 days (`structure-wear-night.ts:24-32`) and recomputes resale from the full-condition basis (`machinery.ts:521-533`). The comment at `perennial-blocks.ts:1210-1213` is therefore accurate and salvage is the worn resale, not the undepreciated cost. The cherry-orchard audit's CH-06 is the correct canonical finding for this area; this one should not be fixed separately.

---

## New findings (enhancement pass)

## NEW-01 - `chillHours` in every perennial profile is dead data

- Severity: Low
- Evidence class: source-verified
- Symbols: `engine/perennial-blocks.ts:85-171` (profiles; apple `chillHours: 900` at `:88`, cherry 1000 at `:136`), no reader anywhere in `src` (grep), `tools/registry/perennial-blocks.ts:468-512` (`get_perennial_profiles` does not expose it).
- Why it matters: each profile advertises a chill requirement that never gates dormancy, bloom, bearing or risk, and no tool even shows it - it is internal dead schema that invites future callers to trust it.
- Exact fix: either consume `profile.chillHours` in the block phenology/bearing path (for example feed it to the vernalization/chilling authority) or remove the field from every profile.
- Positive regression: a low-chill year measurably lowers the block factor or defers bearing; a normal-chill year is unchanged.
- Negative regression: removing the field changes no other profile's yield or establishment value (compare apple, grape, peach, cherry, strawberry).
- Cross-report: same root cause as cherry-orchard CH-A; fix once in the shared profile table.

## Enhancement pass summary

| ID | Severity | Disposition |
| --- | --- | --- |
| M-01 | Medium | Confirmed (duplicate of CH-B) |
| M-02 | Medium | Confirmed |
| M-03 | Medium | Confirmed |
| M-04 | Medium | Confirmed |
| L-01 | Low | Confirmed |
| L-02 | Low | Confirmed |
| L-03 | Low | Confirmed |
| L-04 | Low | Confirmed |
| L-05 | Low | Confirmed |
| L-06 | Low | Corrected (scope 147-149, not 150) |
| L-07 | Low | Confirmed |
| L-08 | Low | Invalidated (PERENNIAL structures do wear) |
| NEW-01 | Low | New (same root cause as cherry CH-A) |

Counts: **10 confirmed / 1 corrected / 1 invalidated / 1 new**.
Cross-report fix collisions: M-01 = cherry CH-B (one shared prune-season fix); L-08 is
superseded by cherry CH-06; NEW-01 = cherry CH-A (one shared profile fix).
