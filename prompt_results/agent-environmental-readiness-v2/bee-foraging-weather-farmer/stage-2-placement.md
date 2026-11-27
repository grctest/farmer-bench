# Stage 2 — Placement

**Question:** do siting and nearby bloom set the weather-exposed nectar baseline?

**Source-verified mechanics:**
- `src/farmbench/tools/livestock/registry-livestock-bees-actions.ts:58` — `manageBeesPlace`; at `:141-167` it resolves a bloom field from `briefing.seam`/move plan/existing seam, checks `BLOOM_CROPS` (`apiary-quality.ts:728-735`), computes `apiaryGeographyFromLandscape` → `geographyForageFactor` (`apiary-quality.ts:512-538`), multiplies by `apiaryPlacementFactor(site, catalog.near_bloom_placement_factor)`, and writes `placementFactor` to the apiary seam.
- Caller-supplied `distanceToBloomKm`/`waterDistanceKm`/`shadePct`/`windbreak` are echoed as ignored (`:153-158`) — landscape truth only.
- `apiary-quality.ts:675-724` — `assessHiveSiting` grades `stock_route`/`water_point`/`spray_adjacent` with `hazardFactor` 0.25/0.2/0.15×proximity; `safe` siting 0. `bees.ts:983,1052,1123` applies the hazard to honey flow and forage weather.
- `apiary-quality.ts:754-798` — `bloomBonusForField` returns `nectarMultiplier` 1.25 for anthesis/grain_fill `BLOOM_CROPS`, 0.3 dearth otherwise; `bees.ts:1061-1081` applies it plus `apiaryBloomActive(day) ? 1 : WILDFLOWER_GAP_FACTOR (0.55)`.

**Assessment:** Exposed, reachable, and persistently consequential: `placementFactor` and `hazardFactor` feed every subsequent day's `nectarFlow` (`bees.ts:1103-1124`), so placement sets the baseline rather than being a one-time notice.

**Fix:** none.
