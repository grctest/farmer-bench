# Stage 6 — Observation and alerts (`lacewing`)

**Verdict: Partially functional.** `buildObservation` discloses active releases; `scout_field` and the release result do not, and the suppression floor is not published.

## Evidence matrix

| Claim | Source symbol | Class | Result |
|---|---|---|---|
| Observation discloses releases | `observe-alerts.ts:2079` (`fieldDecisionProjection` → `beneficialReleases`), `beneficials.ts:235-264#activeBeneficialReleaseView` | source-verified | id, beneficialId, targets, `daysRemaining`, suppression, `enablingTool: release_beneficials` |
| Static catalogue visible | `observe.ts:285-292` | source-verified | efficacy/cost/persistence/targets published |
| `scout_field` omits releases | `field-work.ts:595-646` | source-verified | returns pressure/quality/resistance/advice, no `beneficialReleases` (BEN-04) |
| Release result omits id | `field-work.ts:1321-1340` | source-verified | returns cost + suppression only, despite description promising "release id" (BEN-09) |
| Floor not published | `beneficials.ts:66` | source-verified | `MIN_SUPPRESSION` private and absent from status views (BEN-03) |
| Provenance not linked | `beneficials.ts:221-229` | source-verified | `beneficialProvenanceId` unused (BEN-07) |

## Complete trace

`release_beneficials` posts → next `buildObservation` → `fieldDecisionProjection` → `activeBeneficialReleaseView(field, clock)` → observation `fields[].beneficialReleases`. A hidden-release path exists only if the agent uses `scout_field` or the tool result as its sole status read. No dedicated alert/deadline is emitted for expiry; `daysRemaining` is the only disclosure.
