# Stage 07 — Observation and alerts

**Stage verdict:** Partial (**source-verified**).

| Claim | Source | Evidence |
| --- | --- | --- |
| `manureAlerts`, `mmpCadenceView`, `wasteCollectionDue` live | `manure-storage.ts`, `manure-management.ts`, `waste-system.ts` | source-verified |
| `buildObservation` joins manure alerts | `observe.ts#buildObservation`; `observe-views.ts` | source-verified |
| Status discloses capacity, days-to-full, fines, next tool | `tools/registry/manure-storage.ts:71-115` | source-verified |
| Construction-review notice maps to `file_report` | `observe-alerts.ts:2310-2311` | Now-fixed — source-verified |
| Field-scout facility read absent | no `scout*` tool reads manureStorage | **M-04** — source-verified |

**Trace:** state → `manureAlerts` → `buildObservation` → notices with enabling tools. The facility is observable through `manage_manure action:status`, but not through a field-scout call.

**Findings:** [M-04](../findings-and-fixes.md).
