# Stage 3 — Water and neighbours (hive-siting hazards)

**Intent.** Does proximity to water points or sensitive neighbours change site risk?

**Source-verified.** `assessHiveSiting('water_point')` returns `SITING_WATER_HAZARD` with 1.5 colony health/day, 0.6 herd health/day and 0.2 hazard (`apiary-quality.ts:694-703`); `HIVE_SITE_CONSTRAINTS:615` includes `water_point`. `nearestSensitiveNeighbour` (`community.ts:612-628`) selects the closest beekeeper/water_body/sensitiveCrop/town neighbour and is passed as `neighbourDistanceKm` into siting at `bees.ts:979-987`. In `assessHiveSiting`, proximity `1 - distance/5` clamped [0.2,1] (`:679-682`) scales **only** the sprayer-route hazard and drift exposure (`:711-712`); stock and water hazards are fixed.

**Runtime probe:** water hazard 0.2 regardless of distance; sprayer hazard 0.15 at 0 km vs 0.12 at 1 km.

**Finding (Medium).** A water point five minutes away and one adjacent to the hives carry identical risk; likewise stock-route hazard ignores proximity. **Fix:** apply the same `proximity` multiplier to `SITING_STOCK_HAZARD` and `SITING_WATER_HAZARD` hazard factors.

**Verdict:** water hazards are represented (the older "water not represented at all" claim is stale), but not graded by distance.
