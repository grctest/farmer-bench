# Stage 1 — Orientation (hive-siting hazards)

**Intent.** See candidate site scores, nearby hazards and sensitive neighbours (`lat.md/community-welfare.md#Community standing`, `lat.md/weather.md#Field weather`).

**Source-verified.** `assess_hive_siting` (`tools/registry/quotes.ts:1081-1112`) is a registered read-only tool returning the full `HiveSitingAssessment` (colony/herd health cost, hazard, drift exposure) plus field distances. `get_apiary_quality` (`foundation.ts#apiaryQuality:563`) reports `placement`, `geographyBasis` and `winterRisk`; `ApiaryObservation` (`observe.ts:948`) adds `sitingHazardFactor`, `driftExposureFactor`, `smokeTaintPct`. `apiaryAlerts` (`bees.ts:785-793`) publishes a medium-severity siting notice with the percentage of honey/value lost. `get_field_status` is registered (`registry/observability.ts:435`) for field locations.

**Finding (Low).** `apiaryQuality` omits `sitingHazardFactor` and `driftExposureFactor`; the agent must use `get_observation` to see its current hazard load. **Fix:** add both fields.

**Verdict:** prospective scoring and current-state perception are both exposed; no blocker.
