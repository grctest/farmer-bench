# Stage 6 — Observation and alerts

**Verdict: Partially functional (source-verified).**

## Audited entity and scenario

`lady_beetle` active release on a soybean field; seed `lady-beetle-audit-2026`,
ruleset `realism_v1`, opening `standard`, horizon 365 days.

## What the agent can see

| Surface | Evidence | Disclosed |
|---|---|---|
| Field observation | `src/farmbench/engine/observe.ts#buildObservation` (line 5509); `fieldDecisionProjection` (line 4353) | `beneficialReleases` (full active view), `beneficialCap` (active/max/remaining), `beneficialEligibility` per beneficial with a reason, `strongestBeneficialRelease` |
| Scouting | `scout_field` (`src/farmbench/tools/registry/field-work.ts:708`, data at line 1033) | `beneficialReleases: activeBeneficialReleaseView(field, state.clock)` |
| Catalogue | `observe.ts:490` (`catalogues.beneficials`) | profile fields, `provenanceId`, `provisional`, `maxActivePerField`, `enablingTool: 'release_beneficials'` |
| Expiry alerts | `src/farmbench/engine/observe-alerts.ts#beneficialExpiryAlerts` (line 1377), wired in `observe-views.ts:7614` | an `event` alert (severity high at ≤1 day, medium at ≤3 days) per expiring release, with `enablingTool: 'release_beneficials'` |
| Profit opportunities | `src/farmbench/engine/profit-opportunities.ts` (`beneficials` lever, line 119) | label `Release beneficial insects`, tool `release_beneficials` |

`activeBeneficialReleaseView` (`beneficials.ts:358`) returns:
`id`, `beneficialId`, `targetPestIds`, `targetKind`, `daysRemaining`,
`untilDay`, `windowTruncated`, `suppression`, `provenanceId`, `provisional`,
`consumedLotId`, `enablingTool: 'release_beneficials'`.

## Required trace summary

| Trace item | Value |
|---|---|
| Public tool / action | `scout_field`, `get_observation`, `get_field_status` (field projection) |
| Exact schema | read schemas; `scout_field` `fieldId`/`field_id`, optional `zoneId` |
| Registration / availability | phase `*`, domain `field_work` / `observe` |
| Handler | `field-work.ts#scout_field`; observation builder |
| Engine mutation | none (read paths) |
| Scheduler / Night caller | none; `beneficialExpiryAlerts` runs inside `observe-views.ts:7614` |
| Persisted state / invariants | reads persisted `field.beneficials`; no writes |
| Observation / alert | scouting returns `beneficialReleases`; observation publishes cap/eligibility against `catalogues.beneficials`; expiry alerts name `release_beneficials` |
| Ledger / NAV settlement | none |
| Evidence class | `source-verified` |

## Assessment against the stage requirement

- Active releases, target pests, days remaining, suppression and the next
  enabling tool are all disclosed (scouting and field observation).
- Eligibility is disclosed per beneficial with a specific reason
  (`beneficialFieldEligibility`: `UNKNOWN_PRODUCT`, `NO_ACTIVE_CROP`,
  `INCOMPATIBLE_BENEFICIAL`, `RECORD_CAP_EXCEEDED`, `RELEASED_TODAY`).
- A hidden release is therefore not present.

## Gap — smell test fails on the alert path

The high-pressure pest alerts and treatment advice in
`src/farmbench/engine/pests.ts#pestObservationAlerts` (and the spray-window
alerts) hard-code `enablingTool: 'spray_field'`. There is no pressure alert
that names `release_beneficials` as an alternative enabling tool; the release
is only surfaced via the catalogue, observation fields and the
profit-opportunities slice (readiness rank 6). An agent that reacts only to
alerts will be steered to a spray even when a biological release is legal and
cheaper. This is finding **M-01 (Medium agent friction)** in
`findings-and-fixes.md`.

## Evidence matrix

| Claim | Class | File / symbol |
|---|---|---|
| Scouting returns active releases with days remaining and suppression | `source-verified` | `field-work.ts:1033`; `beneficials.ts#activeBeneficialReleaseView` |
| Observation publishes active releases and cap | `source-verified` | `observe-alerts.ts#fieldDecisionProjection` (line 4353) |
| Observation publishes per-beneficial eligibility and reasons | `source-verified` | `observe-alerts.ts:4357`; `beneficials.ts#beneficialFieldEligibility` |
| Static catalogue publishes profile and enabling tool | `source-verified` | `observe.ts:490` |
| Expiry alerts exist for the final three days | `source-verified` | `observe-alerts.ts#beneficialExpiryAlerts` |
| Expiry alert names `release_beneficials` | `source-verified` | `observe-alerts.ts:1389` |
| Pest pressure alerts only name `spray_field` | `source-verified` | `src/farmbench/engine/pests.ts:819, 1371-1404` |
| Observation exposes the release view test | `committed-artifact` | `tests/unit/biofixes-beneficials.test.ts` ("active releases are observable ...") |

