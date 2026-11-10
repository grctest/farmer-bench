# 01_missing — Gap audit: soil, tillage & field prep

Companion to `01_soil_tillage_field_prep.md`. Method: every Part A mistake was
checked for a committable tool path, every Part B practice for an executable
tool path *plus* a rewarding engine effect. Evidence cites `src/farmbench/`
paths. Verdicts: SUPPORTED (works today) / PARTIAL (possible but toothless or
unrewarded) / MISSING (no path or no effect).

All other gaps from this audit are integrated (soil-class ceilings surfaced via
`get_soil_report`, `plow_required_next`, compaction uplift wiring, stone loads
with picker/dockage, mulch/roll bonus legs, lime spreader-capability gates —
see CHANGELOG Unreleased). Only the item below remains open.

## Partially supported (action possible, consequence or reward absent)

- **Tillage direction / contour / buffer strips.** Slope erosion
  (`erosionLossKgHaPerYear`, `engine/soil.ts`) feeds a soil-memory yield
  factor (`engine/yield.ts`), but tillage direction, contour working
  and buffer strips are not modeled — the good practice is unrewarded.
