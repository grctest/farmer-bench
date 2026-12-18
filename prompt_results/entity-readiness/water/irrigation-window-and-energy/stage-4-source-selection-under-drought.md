# Stage 4 — Source selection under drought

Verdict: **Partially functional**. Evidence class: **source-verified**; runtime not re-probed.

Selection over the two catalog sources is deterministic and the published cuts are correct at catalog level.
The cut is **not** carried to the held right's annual allocation or to both field-level capacity advisories — IEW-01.

## Evidence matrix

| Claim | Source symbol / line | Evidence class | Result |
|---|---|---|---|
| Two real catalog sources resolve | `catalog/data/water/water.json` (`domestic_well`, `river_surface_right`); `catalog/water.ts#parseWaterCatalog` | source-verified | Pass |
| Filter `annual_limit_ml × availability ≥ requiredMl`, `availability > 0`, optional daily capacity | `#selectWaterSource` (catalog/water.ts:137–147) | source-verified | Pass |
| Sort by cost, reliability desc, id | `#selectWaterSource` (148–154) using `#waterSourceCostCents` (82–92) and `compareCodeUnits` | source-verified | Pass |
| Well cut `1−0.25·severity`, reclaimed `1−0.1·severity`, surface cutoff `0.35+(1−reliability)·0.5` | `#waterSourceDroughtAvailability` (63–79) | source-verified | Pass |
| Deterministic for a seeded drought, visible through `get_water_status` | `tools/registry/water.ts:126–189` (`severity`, `sources[].availabilityFactor/capacityLpm/costCentsPerMl`, `recommendedSourceId`) | source-verified | Pass |
| Surface/reclaimed cut reaches order-time feasibility | `field-work-irrigation-gates.ts:73` → `#checkIrrigationFeasibility:824–830` passes `right.sourceType` into `#wellCapacityMm` → `droughtAvailabilityForSource` (water-rights.ts:150–159) | source-verified | Pass (refutes historical caveat wording) |
| Surface/reclaimed cut reaches settlement capacity | `applyIrrigateCompletion:1801–1806` passes `right.sourceType` | source-verified | Pass |
| Held right's annual allocation reflects the catalog cut | `buy_water_right:406–425` persists undroughted `capacityLpm`; `#remainingMlForRight` (water-rights.ts:136–143) uses only persisted `curtailmentPct` | source-verified | **IEW-01** |
| Field-level capacity advisory uses the same cut as the gate | `get_water_status:238` and `observe-alerts.ts:3812` omit `sourceType`, defaulting to the well curve | source-verified | **IEW-01** |

## Complete trace

- **Exposed:** `selectWaterSource` is a pure catalog helper, not a tool; its result is surfaced as `recommendedSourceId` on `get_water_status`, and `fieldDecisionProjection` repeats the same selection for its advisory `sourceId`/`kind` (observe-alerts.ts:3799–3807). Both sources' tariffs, reliability, capacity and availability are published in `sources[]`.
- **Reachable:** `get_water_status` is phase `*`, so the agent can compare sources before any purchase. `buy_water_right` refuses a source whose `waterSourceDailyCapacityLpm(source, severity) <= 0` with `SOURCE_UNAVAILABLE_DROUGHT` and names the remedy.
- **Executed:** selection filters on availability > 0 and annual-volume/daily-capacity sufficiency; ties break on `waterSourceCostCents`, then reliability desc, then canonical id (`compareCodeUnits`). Purchase persists the catalog source type, limit, tariff and reliable flow; `#acquireWaterRight` writes `expiresYearIndex` and preserves prior use.
- **Effective:** at order time and settlement the right's `sourceType` is threaded into `#wellCapacityMm`, so a surface right's flow is cut by the surface curve and a well's by 25% — the *daily* cap is source-correct. But the *seasonal allocation* is not cut, and the two advisory readers show the well curve for a surface right.
- **Observable and recoverable:** `get_water_status` publishes `droughtSeverity`, per-source `availabilityFactor`, `recommendedSourceId`, and `recommendationBlocked.reason/enablingTool` when no source qualifies. `capacity_regression` warnings explain a lower-flow purchase. The surface cutoff at severity 0.475 for reliability 75% is computable from published numbers.
- **Settled and durable:** selection posts nothing. The purchased right's limit/expiry/tariff and the provisional curtailment survive `#assertWater` and the year boundary. A right that expires is refused by `#ensureFieldWater` (279–284).
- **Repeatable and economical:** selection is deterministic (sort with canonical id tie-break) and side-effect free; the well's 25% cut and the surface cutoff are both pure functions of severity.

Finding raised at this stage: **IEW-01 (Medium)** — the annual allocation is not curtailed by the catalog availability and the field-level capacity readers omit `sourceType`. See `findings-and-fixes.md`; the prompt's "only the 25% well cut reaches feasibility and settlement" wording is refuted by `water-rights.ts:825` and `:1804`.
