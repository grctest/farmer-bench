# Findings and fixes — hive-siting environmental hazards

Severity is about the agent's ability to run a consequential 365-day apiary, not about code
elegance. Evidence labels: **source-verified** (read in this checkout),
**committed-artifact** (committed doc/artifact), **historical** (CHANGELOG/lat.md past change).

## Summary

Verdict **READY-WITH-GAPS**: siting hazards exist and settle through colony health, forage
and honey, but the loop leaks at placement persistence, has two drift authorities, and has
no paired profit evidence.

## Findings

### F1 [High] `manage_bees place` never persists `siteKind`

- **Where:** `src/farmbench/tools/livestock/registry-livestock-bees-actions.ts#manageBeesPlace`
  (seam upsert at the end of the handler builds only `colonyId` + briefing/plan fields).
- **Why it matters:** `src/farmbench/engine/bees.ts#createApiarySystem` reads
  `seamByColony.get(colony.id)?.siteKind` to call `assessHiveSiting`. After a plain
  `place site=stock_route`, the hazard can be absent (no seam) or stale (old seam), so the
  agent's placement choice does not reach settlement.
- **Fix:** add `siteKind: site` to the seam written by `manageBeesPlace` (create the seam when
  absent), mirroring `manageBeesReposition`'s `targetSeam`.
- **Evidence:** source-verified (both handlers read in full).

### F2 [High] No paired hive-siting counterfactual / profit lens

- **Where:** `src/farmbench/runner/lifecycle-drivers-environmental.ts` lens registry; no
  apiary-siting spec exists among the published lenses.
- **Why it matters:** the audit cannot show that careful siting beats a lethal site over a
  fixed-seed year; only 1-day availability proxies exist (**committed-artifact**, prompt note).
- **Fix:** add a `hive_site_yard` vs `hive_site_stock_route` lens with a multi-day horizon and
  an apiary NAV metric; register it with `LensCounterfactualSpec` and regenerate the
  reference artifact through the sanctioned script.

### F3 [Medium] Two drift-exposure authorities

- **Where:** `src/farmbench/engine/apiary-quality.ts#assessHiveSiting` /
  `#driftExposureForPlacement` publish a proximity-only factor; the settled roll uses
  `src/farmbench/engine/bees.ts#beeDriftExposureFactor` (geometry + wind + jitter).
- **Why it matters:** a siting preview can promise low drift while the roll settles high, and
  vice versa; an agent optimizing the preview optimizes the wrong number.
- **Fix:** make the roll consume `siting.driftExposureFactor` or delete the duplicate and
  document geometry as the only authority.

### F4 [Medium] Sprayer-route hazard is labelled as a stock hazard

- **Where:** `src/farmbench/engine/bees.ts` notice-code mapping checks only
  `SITING_WATER_HAZARD`; `SITING_SPRAYER_ROUTE` falls through to `HIVE_STOCK_HAZARD`.
- **Fix:** add `HIVE_SPRAYER_HAZARD` (registered in `src/farmbench/tools/tool-codes.ts`) for
  `SITING_SPRAYER_ROUTE`.

### F5 [Low] `allowed` is always true

- **Where:** `src/farmbench/engine/apiary-quality.ts#assessHiveSiting`.
- **Why it matters:** the field name implies a gate that does not exist; a UI could promise a
  refusal. Free-will-with-consequences is a valid policy, but it should be named.
- **Fix:** rename to `placementPermitted` with a doc comment, or refuse stock-route placement
  in `manageBeesPlace` when the caller did not acknowledge the hazard.

### F6 [Low] Neighbour proximity floor hides far neighbours

- **Where:** `src/farmbench/engine/apiary-quality.ts#neighbourProximity` returns at least 0.2
  for any finite distance.
- **Why it matters:** a hive 50 km from the nearest sensitive neighbour still pays 20% of the
  hazard; the decay length (5 km) is undocumented in the tool schema.
- **Fix:** publish the decay constant and let the floor be 0 beyond the drift radius
  (`DRIFT_ADJACENT_FARM_MAX_DISTANCE_KM`), or document the floor as intentional.

## Verified working (no fix)

- **source-verified** water-point hazard is represented (`SITING_WATER_HAZARD`).
- **source-verified** `driftDepositionFactor` varies with wind speed, bearing and distance.
- **source-verified** relocation is priced and stresses colonies (`repositionCost`,
  `hiveMoveStress`), and `reposition` persists the new `siteKind`.
- **source-verified** `nearestSensitiveNeighbour` filters to genuinely sensitive neighbours.
