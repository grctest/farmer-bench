# Stage 4 — Pest interaction (`lacewing`)

**Gate: fully functional (source-verified).**

## Evidence matrix

| Claim | Exact source symbol | Evidence class |
| --- | --- | --- |
| Targets two guilds | `beneficials.ts#BENEFICIAL_PROFILES.lacewing.targetPestIds` (36) | source-verified |
| Crop/pest narrowing | `#cropRelevantBeneficialSuppression` (320–342), `#beneficialSuppression` (345–368) | source-verified |
| Harvest quality consumes factor | `agronomy.ts#fieldPestQuality` (586–587, 1148) | source-verified |

## Complete trace

`beneficialSuppression` counts only active releases targeting the named pest and takes the strongest efficacy, floored at 0.4 (lacewing: `max(0.4, 0.7) = 0.7`). `cropRelevantBeneficialSuppression` narrows to guilds relevant to the crop and returns 1 when none are present (e.g. a crop with neither soybean_aphid nor corn_rootworm). When `activePestIds` is supplied it narrows further to pressure actually present (327–335). The factor multiplies into harvested quality, so a live release against a present target pest improves quality while a control field without a release has factor 1. Source-derived, not runtime-probed. Evidence: source-verified; runtime not probed.

No finding for this stage.
