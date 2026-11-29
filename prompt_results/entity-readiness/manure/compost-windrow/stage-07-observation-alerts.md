# Stage 07 — Observation and alerts

**Stage verdict:** Partial (**source-verified**).

| Claim | Source | Evidence |
| --- | --- | --- |
| `manureAlerts`, `mmpCadenceView`, `wasteCollectionDue` live | storage/management/waste engines | source-verified |
| `buildObservation` joins manure alerts | `observe.ts`; `observe-views.ts` | source-verified |
| Windrow state + turn-due published by status | `tools/manure-storage.ts:104-114` | source-verified |
| Field-scout windrow read absent | no `scout*` tool reads manureStorage | **M-04** — source-verified |

**Trace:** windrow state → `manureAlerts` → `buildObservation` → notices with enabling tools. Windrows are observable via `manage_manure`, not scouting.

**Findings:** [M-04](../findings-and-fixes.md).
