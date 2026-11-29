# Stage 08 — Heterogeneous-field rollup and observation

**Stage verdict:** Functional (**source-verified**).

| Claim | Source | Evidence |
| --- | --- | --- |
| `fieldRollupCropId`, `isHeterogeneousField` | `crop-zones.ts:1136-1149` | source-verified |
| `describeManagementZoneSeam`, `rollupZoneScalars`, `describeFieldZones` | `field-zones.ts` | source-verified |
| `buildObservation` reports per-zone stage/cut/yield/grade/next tool | `observe.ts#buildObservation`, `observe-views.ts:2655`, `realism/zone-observation.ts:36` | source-verified |
| Lagging/failed zone not hidden by rollup | `zoneBriefingAlerts` surfaces per-zone state | source-verified |

**Trace:** zone stands → `fieldRollupCropId` (null on heterogeneous) → observers use `zoneCropValues`/`zoneBriefingAlerts` → `buildObservation`. A lagging zone is disclosed with its enabling tool, not averaged away.

**Findings:** none.
