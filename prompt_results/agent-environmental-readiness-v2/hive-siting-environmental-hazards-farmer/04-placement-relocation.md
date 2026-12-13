# Stage 4 - Placement and relocation

Question: can the agent place hives at a chosen site and later move them to a safer site, and what does that cost?

Evidence class: source-verified. Runtime: not re-probed.

## What works

- `manage_bees place` validates the site against the three placements, refuses a second configuration, charges hive-move stress and writes placement/placement factor: `src/farmbench/tools/livestock/registry-livestock-bees-actions.ts:90-292` (site check 113-122, placement write 205-216, seam upsert 217-224).
- `manage_bees reposition` rewrites the seam site kind on every move and prices the trip: `src/farmbench/tools/livestock/registry-livestock-bees-actions.ts:1219-1387` (`targetSeam.siteKind = site` at 1257-1262, cost 1300-1314, seam write 1340-1347).
- Move stress is priced: `src/farmbench/engine/bees.ts:582-605` (`hiveMoveStress`), constants `UNPLANNED_HIVE_MOVE_HEALTH_LOSS = 3` and `DAYLIGHT_NIGHT_MOVE_HEALTH_LOSS = 1` at `src/farmbench/engine/bees.ts:496-499`. A briefed move costs nothing.
- Move cost: `src/farmbench/engine/apiary-quality.ts:635-652` (`repositionCost`, minimum 0.5 h at the loaded rate).
- Because `reposition` writes `siteKind: site`, moving off a hazardous site clears the hazard: the seam merge in `upsertApiarySeam` (`src/farmbench/tools/livestock/registry-apiary-upkeep.ts:96-117`) replaces the kind.

## What is broken or missing

1. **`place` does not persist the site kind.** The chosen `site` is stored on the colony (`placement`), but the seam is upserted only from a briefing or a move plan (`registry-livestock-bees-actions.ts:217-224`). The apiary tick assesses `seam.siteKind` only (`src/farmbench/engine/bees.ts:1195-1202`), so a plain `place` at `spray_adjacent` (or with a briefing that omits `siteKind`) leaves the siting model off or stale. The fallback at `bees.ts:1258-1259` only covers `spray_adjacent` and only while a spray order makes `driftExposure > 0`. HS-01.
2. **`place` treats a first placement as an unplanned hive move** unless briefed (`planned = briefing.seam !== undefined || movePlan !== undefined`, `registry-livestock-bees-actions.ts:140`), charging 3 health for the initial set-down. HS-13.
3. **`reposition` overwrites any briefed site kind with `site`.** `targetSeam` spreads `briefing.seam` first and then sets `siteKind: site` (lines 1257-1262), so `stock_route`/`water_point` can never be reached by a move; the two hazardous kinds are reachable only via a `place` briefing. The placement vocabulary is 3 values (`isApiaryPlacement`, `src/farmbench/engine/bees.ts:191-195`) while the seam vocabulary is 5 (`foundation-seams.ts:116-124`). HS-10.
4. **No assessment is returned.** Neither `place` nor `reposition` reports the post-move siting assessment; the agent must call `get_apiary_quality` or wait for the tick. `place` returns `site` and `placementFactor` but no hazard (lines 271-291); `reposition` returns `siteKind` but no hazard (lines 1367-1386).
5. **Relocation stress and hazard are not compared.** There is no "is this move worth it" readout: cost (`repositionCost`) plus 3 health versus the future hazard reduction is never presented, and no season run measures payback (see [07-profit.md](07-profit.md)).

## Fixes

- In `manageBeesPlace`, always build the seam patch from the chosen `site` (map `site` into `HIVE_SITE_KINDS`) and merge the briefing patch on top; return the `assessHiveSiting` result. Suggested exact shape at `registry-livestock-bees-actions.ts:217-224`:
  `upsertApiarySeam({...state, apiary}, colonyId, { colonyId, siteKind: (briefing.seam?.siteKind ?? site), ...briefing.seam, ...seamFromPlan })`.
- Let `reposition` accept the full `HIVE_SITE_CONSTRAINTS` set as `site` (or read `siteKind` from the briefing before overriding it) so the hazard kinds are reachable and the move-to-hazard case can be audited.
- Treat the first `place` as planned when it is the colony's initial set-down (no prior placement), or document the 3-point cost in the tool description.
- Return `siting: assessHiveSiting(nextSeamKind, {...})` and the move cost in both results so one call shows the trade.
