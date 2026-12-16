# Stage 7 — Profit

Question: does a fixed-seed 365-day year make extremes consequential and repair worthwhile,
or are panels invulnerable?

## What works

- **source-verified** panels are not invulnerable: hail/fire/wind/blizzard/winter-storm events
  write down condition and resale, the settlement derates kWh by condition, and repair
  (`repair_structure`/`repair_machine` through the shop) restores condition at a priced cost.
- **source-verified** extreme events are reachable by default (non-zero catalog
  probabilities, default-enabled extreme pack), so a fixed seed can hit them.

## Gaps

- **committed-artifact** / **source-verified**: no lens in
  `src/farmbench/runner/lifecycle-drivers-environmental.ts#COUNTERFACTUAL_LENSES` pairs
  "storm hits the panel" vs. "panel protected/repaired"; the prompt notes the profit lens is a
  1-day condition proxy. Whether repair pays is therefore not demonstrated.
- Damage is applied to all structures at once, so a seed with one storm can wipe the whole
  structures bucket; there is no spatial differentiation to learn from.
- The contracted floor keeps revenue positive at zero condition, weakening the "repair is
  worthwhile" signal.

## Fix

- Add a paired lens `panel_storm`/`panel_protected`: same seed, one arm with structure
  condition lowered (or a storm armed), one with `floodSafe`/repair, and compare NAV plus
  settled revenue over a multi-day horizon.
- Revisit the floor at zero condition (see [05-structure-entry](05-structure-entry.md)).
