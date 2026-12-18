# Stage 6 — Wiring

**Question:** inspect `crop-completion-harvest.ts` wiring (reached from
`crop-completion.ts`); are the stone and rock helpers called at harvest, not
just exported?

**Docs:** [[crops#Crops and soil#Yield and harvest#Harvest grading and settlement]],
[[spatial-realism#Spatial realism#Field zones]],
[[scheduler#Work scheduling#Coverage and zones]],
[[engine-support#Engine support utilities#Zone commits and spatial health]].

## The short answer

The helpers *are* called inside `applyHarvestCompletion`. But
`applyHarvestCompletion` is **not called for the default harvest path**: every
opening field is zoned, and the scheduler settles zoned harvests through
`settleZonedHarvest`/`harvestZone`, which contain no stone or rock logic.

## The chain

1. `src/farmbench/engine/scenario.ts` attaches two zones to the opening field
   (`buildOpeningStripZonesForField` → `attachRealismZonesToField`, lines
   729–750).
2. `src/farmbench/engine/scheduler/index.ts#createSchedulerSystem` advances a
   zoned harvest. Zone commits call `applyZoneDECommit` (line 1167) for every
   completed zone.
3. On completion, `deGated = complete && effectData !== undefined &&
   isZoneDEOp('harvest')` and `deZoned = zones.length > 0` are both true
   (lines 2651–2656). If the order has no zone list it fans out
   `applyZoneDECommit` over every zone (lines 2657–2670), and the whole-field
   settlement is skipped by `!(deGated && deZoned)` at lines 2674–2689.
4. `src/farmbench/engine/crop-zone-commit.ts#applyZoneDECommit`'s harvest case
   (lines 1006–1273) calls `#settleZonedHarvest` (line 1065) and
   `crop-zones.ts#harvestZone` (line 1081). Neither imports nor calls
   `stoneBruiseDockagePct`, `soilGradingQualityFactor`, `rockIngestionOutcome`
   or `applyHarvestDowntime` (grep of both files for `stone|rock|grading`: no
   matches).
5. `src/farmbench/engine/crop-completion.ts#applyCropWorkOrderCompletion`
   (lines 1738–1845) → `applyHarvestCompletion` is therefore reached only for
   unzoned fields, or for the direct whole-field callers
   (`hire-contractor.ts` line 985, `coop-system.ts` line 1012).

## Probe

Seed 1, zoned potato harvest through `applyZoneDECommit` on F-001 zone Z-01
(the exact function the scheduler calls):

| field stone | cash delta | lot quantity | lot value | stone after |
|---|---|---|---|---|
| 0 | 0 | 5,618 | 5,191,032 | 0 |
| 3 | 0 | 5,618 | 5,191,032 | 3 |

Identical lots, zero repair, no downtime. The 40-acre whole-field probe on the
same seed and crop (Stage 2) differs sharply by stone load.

## What is broken

**F1 (High): the stone/rock settlement is unreachable on the default path.**
The same bypass also drops `soilGradingQualityFactor` (class ceiling,
compaction, lime, rooting depth) and the harvest-summary write
(`upsertHarvestSummary` is only called from the whole-field grain and flower
paths), so `manage_harvest status` has no grain rows for a normal zoned run.

## Verdict

**BROKEN on the default configuration.** The wiring inside
`crop-completion-harvest.ts` is correct; the caller that would invoke it is
skipped because the field is zoned.

## Fix (exact)

- In `crop-zone-commit.ts#settleZonedHarvest`, add the shared terms from
  `applyHarvestCompletion`: `stoneDockage` for stone-sensitive crops,
  `soilGradingQualityFactor({…, stoneLoad, cropId})` into `valueFactor`, and
  the `rockIngestionOutcome` repair/downtime once per order (not per zone) in
  `applyZoneDECommit`'s harvest case. Factor the common block into a helper in
  `crop-completion-harvest.ts` so both paths call one authority.
- Alternatively, after all zones commit, let the scheduler run the whole-field
  completion for settlement-only effects (stone/rock/summary) while keeping the
  per-zone lot minting; guard it with a once-key per order.
- Add `upsertHarvestSummary` to the zoned path or to the order-level settlement.
