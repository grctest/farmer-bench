# Stage 07 — Observation and alerts

**Stage verdict:** Partial (**source-verified**).

| Claim | Source | Evidence |
| --- | --- | --- |
| `manureAlerts`, `mmpCadenceView`, `wasteCollectionDue` live | storage/management/waste engines | source-verified |
| `buildObservation` joins manure alerts | `observe.ts`; `observe-views.ts` | source-verified |
| Construction-review notices carry `file_report` | `observe-alerts.ts:2310-2311` | Now-fixed — source-verified |
| Facility status read discloses fill / days-to-full | `tools/manure-storage.ts:71-115` | source-verified |
| Field-scout facility read absent | no `scout*` tool reads manureStorage | **M-04** — source-verified |

**Trace:** state → alerts → `buildObservation` → notices with enabling tools. The facility is observable via `manage_manure`, not via scouting.

**Findings:** [M-04](../findings-and-fixes.md).

## Renewal (current source)

Renewed 2026-11-30 by direct source read: **Partially functional — M-04 no scout_field facility read**. Current authority/authorities: `tools/registry/manure-storage.ts action:status`, `observe-alerts.ts (scout_field gap)`. No dispatcher probe, live provider, `bun test` or full suite was run.
