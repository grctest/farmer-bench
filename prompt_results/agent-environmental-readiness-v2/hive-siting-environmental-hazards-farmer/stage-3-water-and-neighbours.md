# Stage 3 — Water and neighbours (hive-siting hazards)

**Intent.** Proximity to water points or sensitive neighbours should change site risk (`lat.md/community-welfare.md`).

**Source-verified [S].** `assessHiveSiting('water_point')` returns `SITING_WATER_HAZARD` (hazard 0.2, `herdHealthPerDay 0.6`) at `:694-703` — water-point hazard **is** represented. `nearestSensitiveNeighbour` (`community.ts:612`) supplies `neighbourDistanceKm`; `assessHiveSiting:679-682` converts it to `proximity = clamp(1 - distanceKm/5, 0.2, 1)`.

**Runtime probe [R].** water → hazard 0.2 flat regardless of `neighbourDistanceKm`; spray scales from 0.135 (0.5 km) to 0.03 (5 km).

**Findings.**
- **Medium (F41-03) [S]/[R]** — `proximity` is computed but only applied to `spray_adjacent`; water-point (and stock) hazards ignore neighbour distance. **Fix:** apply proximity to all three hazard factors.

**Resolved:** water-point hazard is represented and sensitive neighbours are consulted — the older "no water hazard" concern no longer reproduces.
