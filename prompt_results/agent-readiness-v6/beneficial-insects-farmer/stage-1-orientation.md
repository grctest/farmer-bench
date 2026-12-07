# Stage 1 - Orientation

Discover pest guilds, field pressure, active releases, remaining persistence and the next enabling tool from public reads.

## Evidence matrix

| Gate | Result | Evidence |
| --- | --- | --- |
| Exposed | Pass | `get_observation`, `get_field_status`, `get_crop_guide` and `release_beneficials` are registered reads/actions. |
| Reachable | Pass | Observation and field status are phase `*`; no hidden state needed. |
| Executed | Pass | `buildObservation` publishes the beneficial catalogue and active release view. |
| Effective | Partial | Pressure and persistence are visible; the advisory suppression can be optimistic about which guilds are present. |
| Observable/recoverable | Pass | Catalogue entries carry `enablingTool: release_beneficials`; field rows carry active releases. |
| Settled/durable | N/A | Read-only. |
| Repeatable/economical | N/A | Read-only. |

## Trace

- **Tool/schema:** `get_observation` (order 0), `get_field_status` (1.5), `get_crop_guide` (7.5), `release_beneficials` (24.6).
- **Registration/availability:** observation tools are phase `*`; `release_beneficials` is `M/A/E` (`src/farmbench/tools/registry/field-work.ts:1695-1703`).
- **Handler:** `buildObservation` publishes `BENEFICIAL_PROFILES` as a static catalogue with an enabling tool (`src/farmbench/engine/observe.ts:318-325`). Field observation includes `beneficialReleases` from `activeBeneficialReleaseView` (`src/farmbench/engine/observe-alerts.ts:3030`).
- **Engine mutation:** none.
- **Scheduler/Night caller:** none for the read.
- **Persisted state/invariants:** reads `field.beneficials` and `greenhouseClimate.beneficialReleaseRecords`.
- **Observation/alert:** `activeBeneficialReleaseView` reports id, beneficial id, targets, days remaining, suppression and `enablingTool` (`src/farmbench/engine/beneficials.ts:250-279`). Greenhouse alerts raise the sticky-card threshold path with `manage_greenhouse action=beneficials` (`src/farmbench/engine/greenhouse-climate.ts:704-706`).
- **Ledger/NAV:** none.
- **Source symbol:** `src/farmbench/engine/beneficials.ts#activeBeneficialReleaseView`; `src/farmbench/engine/observe.ts#buildObservation`.
- **Evidence class:** source-verified.

## Stage result

Orientation is live: the agent can enumerate profiles and see active releases. The per-release `suppression` value is computed from only the first target pest (`src/farmbench/engine/beneficials.ts:272-276`), so it can describe a different guild than the one on the field (IC-61-3).
