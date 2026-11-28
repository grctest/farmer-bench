# Stage 1 — Orientation (hive-siting hazards)

**Intent.** The agent must see candidate site scores, nearby hazards and sensitive neighbours before placing hives (`lat.md/community-welfare.md`, `lat.md/weather.md`, `lat.md/compliance-trade.md`).

**Source-verified [S].** `get_apiary_quality` (`foundation.ts#apiaryQuality:609-663`) reports `placement`, `geographyBasis`, health/population; `get_field_status` is registered. `assess_hive_siting` exposes `assessHiveSiting` scores; `ApiaryObservation:948+` carries `sitingHazardFactor`/`driftExposureFactor`. `nearestSensitiveNeighbour` (`community.ts:612`) supplies neighbour proximity.

**Findings.**
- **Low (F41-04) [S]** — `get_apiary_quality` omits hazard/drift factors, so the primary tool hides current site risk. **Fix:** add both fields.
- **Medium (F41-02) [S]** — the `placement` shown can disagree with the `seam.siteKind` actually used for assessment after a `manageBeesPlace` move. **Fix:** keep `siteKind` in sync with placement.

**Resolved:** siting scores and neighbour hazards are observable pre-placement — confirmed live.
