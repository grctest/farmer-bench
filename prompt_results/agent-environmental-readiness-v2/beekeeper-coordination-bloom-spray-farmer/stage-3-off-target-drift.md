# Stage 3 — Off-target drift (beekeeper coordination / bloom spray)

**Intent.** Drift from a neighboring spray should reach adjacent hives (`lat.md/compliance-trade.md`, `lat.md/weather.md`).

**Source-verified [S].** `driftOffTarget` (`application-constraints.ts:285`) is enforced at `:353`/`:1317`. `bees.ts:1000-1014` computes `driftSetbackDistanceM` and `driftDepositionFactor` from seeded source/target field locations, wind speed and direction, multiplying the catalog `spray_drift_exposure_probability` by `siting.driftExposureFactor`.

**Runtime probe [R].** `assessHiveSiting('spray_adjacent', {neighbourDistanceKm:0.5})` → `driftExposureFactor 0.9`; at 5 km → `0.2`, so drift exposure is weather/site graded where the code path is reached.

**Findings.**
- **Medium (F36-02) [S]** — the graded drift roll only fires for `spray_adjacent` or `SITING_SPRAYER_ROUTE` placements (`bees.ts:1022-1023`); a `near_bloom` hive beside a sprayed field is skipped despite available geometry. **Fix:** apply `driftDepositionFactor` to all placements using hive/field locations.

**Resolved:** off-target drift is enforced and reaches colonies where the adjacency gate opens.
