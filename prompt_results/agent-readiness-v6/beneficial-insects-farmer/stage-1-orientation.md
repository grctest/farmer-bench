# Stage 1 - Orientation

Can the agent discover target pest guilds, field pressure, active releases, remaining persistence, and the next enabling tool from public reads rather than hidden constants?

Verdict: **Functional** (source-verified).

## Evidence matrix

| Gate | Evidence | Class |
|---|---|---|
| Exposed | `get_field_status` and farm observation are registered reads; no dedicated beneficial tool needed. Release view is projected into `get_field_status` via `src/farmbench/engine/observe-alerts.ts:3455` (`beneficialReleases: activeBeneficialReleaseView(field, state.clock)`). | source-verified |
| Reachable | Pure reads, phase `*`; no cash, inventory or enabling tool required. | source-verified |
| Executed | `src/farmbench/engine/beneficials.ts#activeBeneficialReleaseView` filters by `isActiveBeneficialRelease` and maps id, beneficialId, targetPestIds, daysRemaining, suppression, enablingTool (`beneficials.ts:250-279`). | source-verified |
| Effective | The view is the same active-window predicate settlement uses (`isActiveBeneficialRelease`, `beneficials.ts:78-87`), so an expired release is never advertised. | source-verified |
| Observable | Static profiles and the active-release cap are in the observation catalogue: `src/farmbench/engine/observe.ts:328-337` maps `BENEFICIAL_PROFILES` with `enablingTool: 'release_beneficials'` and `MAX_BENEFICIAL_RELEASES_PER_FIELD`. `profit-opportunities.ts:115-117` lists the `beneficials` opportunity with tool `release_beneficials`. | source-verified |
| Recoverable | A release response carries `provenanceId` and the suppression factor (`src/farmbench/tools/registry/field-work.ts:1774-1793`); rejections carry specific codes (`UNKNOWN_PRODUCT`, `NO_ACTIVE_CROP`, `INCOMPATIBLE_BENEFICIAL`, `RECORD_CAP_EXCEEDED`, `INSUFFICIENT_FUNDS`, `PRECONDITION_FAILED`). | source-verified |
| Settled/durable | No settlement in this stage. | n/a |

## Trace

- Public read: `get_field_status` -> `{ beneficialReleases: [{ id, beneficialId, targetPestIds, daysRemaining, suppression, enablingTool }] }`; the greenhouse status action publishes `beneficialReleases` as a count and `diseaseFactor` (`src/farmbench/tools/registry/greenhouse.ts:215-278`).
- Catalogue read: farm observation `catalogues.beneficials` (static profiles) and `catalogues.wildlife` style siblings; the release tool response also republishes the profile's target list and provenance id.
- Pest-guild target truth is public through `PEST_PROFILES` mirrored in observation/advice reads; a release is only accepted when `beneficialTargetsCrop` finds a published guild of the planted crop (`src/farmbench/engine/beneficials.ts:310-326`).
- Hidden state: none required to orient. `daysRemaining` is `max(0, untilDay - clock.day)` and suppression is recomputed live, not stored.

## Notes

- `activeBeneficialReleaseView` reports suppression for only `profile.targetPestIds[0]` (`beneficials.ts:275`), so for a multi-guild organism (lacewing: soybean aphid and corn rootworm) one number cannot describe both guilds (finding BI-03, Low). It is still discoverable, just incomplete.
- The greenhouse status reports a raw release count rather than per-record remaining days; a field-level read has the dated details.
