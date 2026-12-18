# Stage 6 - Observation and alerts

Scope: does scouting disclose active releases, target pests, days remaining and suppression, plus the next enabling tool?

Scenario: `beneficial-02-lacewing`, ruleset `realism_v1`, F-001 40 acres soybean, release day 140, horizon 365. Not run.

## Evidence matrix

| Gate | Evidence | Class | Verdict |
|---|---|---|---|
| Exposed | `catalogues.beneficials`, per-field `beneficialReleases`, `scout_field`, expiry alerts | source-verified | Pass |
| Reachable | all are in the standard `get_observation` / `scout_field` output; alert fan-in runs in `buildObservationTail` | source-verified | Pass |
| Executed | `activeBeneficialReleaseView` projects id, beneficialId, targetPestIds, daysRemaining, suppression, enablingTool | source-verified | Pass |
| Effective | the projection is advisory-labelled (`settlementInput: false`) and lists `beneficialReleases` among its projected fields | source-verified | Pass |
| Observable | next enabling tool `release_beneficials` is named by the view and the expiry alert | source-verified | Pass |
| Hidden release | none found: any active record on any field appears in the field projection | source-verified | Pass |

## Trace

| Field | Reading |
|---|---|
| Tool / schema | `get_observation` (standard observation), `scout_field`, `get_field_status`-style field projection |
| Registration / availability | read tools phase `*` |
| Handler | `scout_field` returns `beneficialReleases` at the top of its data; the observation builds the same view per field |
| Engine mutation | none (read-only) |
| Scheduler / Night caller | `buildObservationTail` adds `beneficialExpiryAlerts` every observation |
| Persisted state / invariants | reads `FieldState.beneficials` through the shared active predicate |
| Observation | `catalogues.beneficials` = profiles + `maxActivePerField` + `enablingTool`; `fields[].beneficialReleases`; `alerts[]` expiry entries |
| Ledger / NAV settlement | none (advisory projection, `settlementInput: false`) |
| Exact source symbols | `buildObservation`, `fieldDecisionProjection`, `activeBeneficialReleaseView`, `beneficialExpiryAlerts`, `buildObservationTail`, `ADVISORY_PROJECTION_BASIS` |
| Evidence class | source-verified; no runtime probe |

## What is published

- `catalogues.beneficials[]`: `id`, `name`, `targetPestIds`, `efficacy`, `costCentsPerAcre`, `persistenceDays`; plus `maxActivePerField: 6` and `enablingTool: 'release_beneficials'` (validated against the registry).
- Per field: `beneficialReleases[]` with `id`, `beneficialId`, `targetPestIds`, `daysRemaining`, `suppression`, `enablingTool`. The whole field projection is wrapped in `advisoryProjection` with `projectedFields` including `beneficialReleases`.
- Expiry alert when `daysRemaining <= 3`: high at <= 1 day, medium otherwise, `basis: 'advisory-projection'`, `settlementInput: false`, `enablingTool: 'release_beneficials'`.
- Release result (mutation): `costCents`, `priceBasis`, `acres`, `releaseId`, `lotId`, `provenanceId`, `suppression`.

## Findings

- **BEN-W3 (Low)** - the view's `suppression` is computed from the release profile's first target only and ignores stage and pressure, so it can differ from the factor settlement applies. Its doc comment calls it "the same suppression factor settlement uses". Fix as in stage 3.
- **BEN-W14 (Low)** - the provisional provenance id is not resolvable through any tool and the catalogue omits confidence/tolerance.
- **BEN-W18 (Low)** - the persisted release record stores only `id`, `beneficialId`, `releasedYearIndex`, `releasedDay`, `untilDay`. Cost, lot id, provenance id and target pests are not persisted with it, so later observation must re-derive targets from the current profile table and the ledger memo. Fix: persist the priced fields on `BeneficialRelease` (or publish a release history read from the ledger).

## Verdict

Observation and alerts: **Pass** for disclosure of active releases, targets, days remaining, suppression and the enabling tool, with the advisory basis correctly published. The suppression value is potential rather than settlement (BEN-W3) and provenance is opaque (BEN-W14). No observation was rendered at runtime.
