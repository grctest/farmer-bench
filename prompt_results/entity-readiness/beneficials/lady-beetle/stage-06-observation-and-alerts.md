# Stage 6 — Observation and alerts (`lady_beetle`)

**Gate: fully functional (source-verified).**

## Evidence matrix

| Claim | Exact source symbol | Evidence class |
| --- | --- | --- |
| Active releases disclosed with id/targets/days/suppression | `beneficials.ts#activeBeneficialReleaseView` (235–264) | source-verified |
| Live caller in observation | `observe-alerts.ts:2079` | source-verified |
| Profile catalog exposed | `observe.ts` (300–307) | source-verified |

## Complete trace

`activeBeneficialReleaseView` filters active releases and returns `id`, `beneficialId`, `targetPestIds`, `daysRemaining`, `suppression` (the settlement factor via `beneficialFieldFactor(field, clock, targetPest)`), and `enablingTool:'release_beneficials'`. It is attached to observation by `observe-alerts.ts:2079` — the stale "hidden release" claim is resolved. The catalog in `observe.ts` publishes `costCentsPerAcre`, efficacy, targets and persistence so an agent can price the release. Note: `scout_field` itself omits the release list (shared with lacewing BEN-04), but buildObservation discloses it. Evidence: source-verified; runtime not probed.

No independent finding for this stage (the release-list omission is tracked as BEN-04 in lacewing).
