# Stage 4 — Placement and relocation (hive-siting hazards)

**Intent.** Can the agent move hives to a safer site, and at what cost?

**Source-verified chain.** `manageBeesPlace` (`registry-livestock-bees-actions.ts#manageBeesPlace:58`) accepts only `yard|near_bloom|spray_adjacent` (`isApiaryPlacement:171`), requires a stand plan when contracted (`:89-99`), applies `hiveMoveStress` (`:107-111`) and charges `repositionCost` when a plan names a distance (`:113-130`). `manageBeesReposition` (`registry-livestock-bees-actions.ts:1179+`) always charges `repositionCost` and posts `professional_fees/cash` (`:1191-1203`). Both call `upsertApiarySeam` (`registry-apiary-upkeep.ts:96-113`), which **merges** the patch over the prior seam (`:111`).

**Finding (Medium).** The siting hazard in `bees.ts:980-987` is derived from `seam.siteKind`, not `entry.placement`. A colony moved from a `water_point`/`stock_route` seam to `yard` via `manage_bees action:place site=yard` (or `reposition`) without explicitly supplying `siteKind:'yard'` keeps the old `siteKind` in the merged seam and continues to take hazard health loss and honey discount. **Fix:** in both handlers, set `siteKind` to the new placement whenever the caller does not supply one.

**Verdict:** move mechanics and costs are real; the stale seam is the blocker for genuine hazard escape.
