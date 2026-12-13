# Stage 8 - Heterogeneous-field rollup and observation

**Stage question:** Do the rollup readers and `buildObservation` report per-zone stage, cut counter, yield, grade and next enabling tool while preserving heterogeneity?

## Gate verdicts

| Gate | Verdict | Evidence class |
|------|---------|----------------|
| Exposed | Pass | source-verified |
| Reachable | Pass | source-verified |
| Executed | Pass | source-verified |
| Effective | Pass | source-verified |
| Observable & recoverable | Pass | source-verified |
| Settled & durable | Pass | source-verified |
| Repeatable & economical | Not verifiable | - |

## Evidence matrix

| Claim | Exact file/symbol | Evidence class | Verdict |
|-------|-------------------|----------------|---------|
| Rollup crop id and heterogeneity detection | `src/farmbench/engine/crop-zones.ts#fieldRollupCropId` (1555-1570), `#isHeterogeneousField` (1571-1585), `#legacyToolGuard` (1589-1592) | source-verified | confirmed |
| Zone seam description for readers | `#describeManagementZoneSeam` (1633-...); `src/farmbench/tools/registry/observability.ts#getFieldStatus` (537-559) | source-verified | confirmed |
| Zone rows keep per-zone acres, crop and yield potential | `observability.ts#getFieldStatus` (551-559) | source-verified | confirmed |
| Scalar rollups are acres-weighted and keep per-zone progress | `src/farmbench/engine/field-zones.ts#rollupZoneScalars` (253-295) | source-verified | confirmed |
| Field zones reader publishes counts, headland, yield factor and scalars | `#describeFieldZones` (530-567) | source-verified | confirmed |
| Observation carries zone briefings and per-field flower cutting state | `src/farmbench/engine/realism/zone-observation.ts#zoneBriefingAlerts` (40-58); `src/farmbench/engine/observe-views.ts` (2802); `src/farmbench/engine/observe.ts` (1150) | source-verified | confirmed |
| Whole-field verbs on heterogeneous fields fan out with a notice, never silently | `src/farmbench/engine/zone-fanout.ts` (`MIXED_FIELD_USE_ZONE_TOOL`, 159-166) | source-verified | confirmed |

## Trace

Field zones → `describeFieldZones` per-zone rows → `get_field_status` → `buildObservation` zone briefing (stage, cutting, stress) → alert with severity and enabling tool. Heterogeneous fields keep all zone rows; rollups only aggregate scalars.

## Gaps

- None source-verified.
