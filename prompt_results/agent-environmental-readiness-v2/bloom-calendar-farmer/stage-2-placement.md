# Stage 2 — Placement

**Question:** does placing hives beside anthesis crops raise the nectar baseline?

**Source-verified chain:**
- `src/farmbench/tools/livestock/registry-livestock-bees-actions.ts:58` — `manageBeesPlace`; `:141-151` resolves a bloom field from briefing/move plan/existing seam, checks `BLOOM_CROPS` (`apiary-quality.ts:728-735`), derives landscape geography; `:159-167` writes `placementFactor = apiaryPlacementFactor(site, catalog.near_bloom_placement_factor) × geographyForageFactor(...)`, with caller geography args echoed as ignored.
- Catalog value: `src/farmbench/catalog/data/apiary/apiary.json` publishes `near_bloom_placement_factor = 1.15`.
- `src/farmbench/engine/apiary-quality.ts:512-538` — `geographyForageFactor` rewards short bloom distance (floor 0.6), water proximity, shade and windbreak.
- `src/farmbench/engine/bees.ts:1052-1113` — `placementFactor` multiplies `nectarFlow` every night during the nectar season, so placement is a persistent baseline.
- `BLOOM_CROPS` = canola, sunflower, pumpkin, potato, alfalfa, cover_mix — all are valid `CROP_IDS` (`catalog/schemas.ts:43-66`).

**Assessment:** Exposed, reachable and consequential; no dead constant. `assessHiveSiting` (`apiary-quality.ts:675`) separately grades hazardous sites and feeds `hazardFactor` to the same gain.

**Fix:** none.
