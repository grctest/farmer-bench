# Stage 4 — Pest interaction (`lady_beetle`)

**Gate: fully functional (source-verified).**

## Evidence matrix

| Claim | Exact source symbol | Evidence class |
| --- | --- | --- |
| Release targets soybean_aphid | `beneficials.ts#BENEFICIAL_PROFILES.lady_beetle.targetPestIds` (28) | source-verified |
| Active-release suppression applies only to named pest | `#beneficialSuppression` (345–368) | source-verified |
| Harvest quality consumes factor | `agronomy.ts#fieldPestQuality` (586–587), settlement call (1148) | source-verified |

## Complete trace

`beneficialSuppression` considers only active releases whose `targetPestIds` include the pest (358–363) and takes the strongest efficacy, floored by `Math.max(MIN_SUPPRESSION, 1−efficacy)`. For lady beetle that is `max(0.4, 0.65) = 0.65`. `cropRelevantBeneficialSuppression` narrows to crop-relevant guilds (soybean_aphid for soybean) and returns 1 when none are present (329–341). The factor multiplies into `fieldPestQuality`, so a live release against an active soybean_aphid pressure improves harvested quality; a control field with no release has factor 1 and is unchanged. Note this is a source-derived seam; a seeded run was not executed. Evidence: source-verified; runtime not probed.

No finding for this stage.
