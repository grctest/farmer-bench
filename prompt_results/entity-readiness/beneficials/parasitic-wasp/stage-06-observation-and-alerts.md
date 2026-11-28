# Stage 6 — Observation and alerts (`parasitic_wasp`)

**Verdict: Partially functional.**

## Evidence matrix

| Claim | Source symbol | Class | Result |
|---|---|---|---|
| Observation discloses releases | `observe-alerts.ts:2079`, `beneficials.ts:235-264#activeBeneficialReleaseView` | source-verified | id, targets, daysRemaining, suppression, enabling tool |
| Static catalogue | `observe.ts:285-292` | source-verified | profile published |
| `scout_field` omits releases | `field-work.ts:595-646` | source-verified | no `beneficialReleases` (BEN-04) |
| Result omits id | `field-work.ts:1325-1338` | source-verified | no `releaseId` despite description (BEN-09) |
| Floor / provenance hidden | `beneficials.ts:66,221-229` | source-verified | `MIN_SUPPRESSION` private; provenance helper uncalled (BEN-03, BEN-07) |

## Complete trace

`release_beneficials` → next `buildObservation` → `fieldDecisionProjection` → `activeBeneficialReleaseView`. No dedicated expiry alert; `daysRemaining` is the only disclosure. Hidden release occurs only for agents relying on `scout_field` or the tool result.
