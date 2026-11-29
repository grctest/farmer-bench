# Stage 6 — Observation and alerts (`lacewing`)

**Gate: pass with Medium gap BEN-04.**

## Evidence matrix

| Claim | Exact source symbol | Evidence class |
| --- | --- | --- |
| `buildObservation` discloses releases | `beneficials.ts#activeBeneficialReleaseView` (235–264), `observe-alerts.ts:2079` | source-verified |
| `scout_field` omits release list | `field-work.ts#scout_field` result (645–692) | source-verified |
| Profile catalog exposed | `observe.ts` (300–307) | source-verified |

## Complete trace

`activeBeneficialReleaseView` returns active releases with id, targets, days remaining and settlement suppression, attached to `buildObservation` by `observe-alerts.ts:2079` — so a hidden-release claim is not reproducible there. **BEN-04 [Medium]:** `scout_field` (`field-work.ts:645–692`) returns pressure/quality/resistance/advice but no `beneficialReleases`; an agent scouting a field does not see the active release list unless it reads the observation surface. The scouting `pestQuality` does include the beneficial factor (`field-work.ts:511`), but the release id/targets/days are omitted. Evidence: source-verified; runtime not probed.
