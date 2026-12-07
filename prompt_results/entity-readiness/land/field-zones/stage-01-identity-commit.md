# Stage 1–2: identity/discovery and zone commit/rollback

Entity: one field's zones. seed 42, `realism_v1` (cell 5 m), 365 days.
Runtime **not re-probed**.

## Evidence matrix

| Gate | Claim | Evidence | Class |
|---|---|---|---|
| Exposed | Zone bounds MIN 1 / MAX 6, potential 0..200, acre tolerance 0.01 | `src/farmbench/engine/field-zones.ts:31-40` | source-verified |
| Exposed | Zone tool `management_zones` registered; `get_management_zones` | `src/farmbench/tools/registry/advanced-systems.ts:2221,2247` | source-verified |
| Executed | `createFieldZones` is the sole atomic writer of `zones`/`zoneSoils`/`zoneHistories` | `field-zones.ts:465-527` | source-verified |
| Executed | `buildFieldZonesFromSamples` distributes acres to sum exactly to field acres | `field-zones.ts:314-363` (last zone absorbs rounding) | source-verified |
| Executed | `buildFieldZonesFromPlan` validates 1..6, sum ≤ field acres, potential bounds | `field-zones.ts:381-399`, `:72-171` | source-verified |
| Rejection | Invalid zone → `VALIDATION_ERROR` without state change | `advanced-systems.ts:2218-2228` (`zoneDefinitionRefusal`) | source-verified |
| Rejection | Duplicate zone id rejected | `field-zones.ts:96` (`ids.has`) | source-verified |
| Guard | Acre sum upper-bounded (`> fieldAcres + tol` throws) | `field-zones.ts:166-170` | source-verified |
| Observable | Zone description reader | `field-zones.ts:530` (`describeFieldZones`) | source-verified |

## Trace

- Tool: `management_zones` (domain `management_zones`), input parsed by
  `parseZoneDefinitions`, then `createFieldZones(state, fieldId, input)`.
- Builder: samples → `buildManagementZones` + acre share; plan → validated
  `ZoneState[]`.
- Atomic commit: both builders and `assertFieldZones` run before any state is
  written; a throw is caught and returned as a refusal, so the field is
  unchanged (rollback by construction).
- Persisted: `field.zones`, `field.zoneSoils` (initialized to the field mean),
  `field.zoneHistories` (seeded from prior zone histories via
  `withFieldZoneHistories` + `zoneHistoryContributionsFromZones`).
- Observation: `describeFieldZones` (`zoneCount`, `headlandAcres`, per-zone rows).

## Stage verdicts

- **1 Identity/discovery: fully functional (source).** Bounds are enforced and
  the agent-facing tools exist.
- **2 Commit/rollback: fully functional (source).** Atomic, non-destructive on
  rejection, duplicate-id and range checks present. Acre sum is intentionally
  only upper-bounded (headland acres are allowed).
