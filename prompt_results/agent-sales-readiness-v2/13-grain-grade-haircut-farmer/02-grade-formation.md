# Stage 2 — Grade formation

**Question:** how is grade written onto a harvested or stored lot, and can the agent read it back?

## What the source shows

- `src/farmbench/engine/harvest.ts#harvestGrade` assigns a grade from moisture and
  test weight (15.5% moisture, 54 lb floor, 58 lb top-grade floor):
  `high moisture`, `light test weight`, `US No. 1` or `US No. 2`.
- `src/farmbench/engine/harvest.ts#harvestToInventory` is the single lot-mint
  choke point and stamps engine-derived bruise, sprout, variety and programme
  identity on the lot.
- `src/farmbench/engine/crop-quality.ts#grainGradeAfterStorageDays` and
  `src/farmbench/engine/drying.ts#effectiveGradeForLot` regrade stored lots
  (storage aging, DON, moisture, malting germination, bruise).
- The grade is carried on the lot and read back by `effectiveGradeForLot`,
  `get_inventory`, `get_field_status` and the sales observation slices.

## Verdict

**Works.** Grade is engine-derived and persisted, never a caller label, and is
readable back through public tools.

## Evidence

Source-verified: `engine/harvest.ts#harvestGrade`, `#harvestToInventory`;
`engine/drying.ts#effectiveGradeForLot`.
