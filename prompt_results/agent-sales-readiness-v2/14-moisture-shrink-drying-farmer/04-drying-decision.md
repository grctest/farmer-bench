# Stage 4 — Drying decision

**Question:** call `estimateDrying` and `grainGradeAfterDrying`; do they change
the lot's state, grade and eventual price?

## What the source shows

- `src/farmbench/engine/drying.ts#estimateDrying(quantityBu, moisture, target,
  rate)` is a pure estimate: dry-matter-preserving output
  `qty*(100-moist)/(100-target)`, shrink bushels, moisture points, drying hours
  from `PROVISIONAL_DRYER_CAPACITY_BU_PER_HOUR`, fuel gallons, and a cost. Live
  callers: `tools/registry/storage.ts` (line 2196) for the preview and
  `drying.ts#dryGrainLot` (line 807).
- `src/farmbench/engine/drying.ts#dryGrainLot` mutates the lot: it moves moisture,
  resets the loss share and aging clock, drops stale aeration metadata, and
  regrades through `src/farmbench/engine/crop-quality.ts#grainGradeAfterDrying`.
- `grainGradeAfterDrying` live callers: `drying.ts#dryGrainLot`,
  `drying.ts` aeration path, `tools/registry/storage.ts` and
  `automation-effects.ts` (the Night dryer).
- Fuel and the commercial fee post behind once keys
  (`drying.ts#dryerBatchOnceKey`), so a replay cannot double-charge.

## Verdict

**Works.** The estimate is advisory; the actual `dry_batch`/Night dryer changes
state, grade and therefore price, and pays real cost.

## Evidence

Source-verified: `engine/drying.ts#estimateDrying`, `#dryGrainLot`,
`engine/crop-quality.ts#grainGradeAfterDrying`.
