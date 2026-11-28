# Stage 4: Suppression — beneficial-insects-farmer

## Stage verdict

Partially functional (source-verified), with Medium M-61-1.

## Scope

Trace active releases through pest-specific suppression, crop quality, agronomy ticks, harvest yield and settlement; verify non-target guilds are not suppressed.

## Evidence matrix

| Gate | Current source | Evidence |
|---|---|---|
| Exposed | Suppression factor published as `qualityFactor`/field projection | source-verified |
| Reachable | Active release seam required | source-verified |
| Executed | `createAgronomySystem` calls `fieldPestQuality` with `fieldPestSuppression(...)` | source-verified |
| Effective | `cropRelevantBeneficialSuppression` takes strongest efficacy over crop-relevant guilds, exactly 1 with none; but no `activePestIds` passed | source-verified |
| Observable | Active releases and factor disclosed | source-verified |
| Settled | Quality feeds crop sale gates | source-verified |
| Repeatable | Year-aware active-window math | source-verified |

## Positive path

A release matched to an actively pressured guild improves `fieldPestQuality`, yield and sale eligibility.

## Negative / guard path

No release stays exactly 1; non-target guilds are excluded by `cropRelevantPestIds`. **M-61-1:** a release can report suppression on a crop-relevant guild with no active pressure because the optional narrowing is never supplied.

## Exact source citations

- src/farmbench/engine/agronomy.ts#fieldPestSuppression#fieldPestQuality#createAgronomySystem
- src/farmbench/engine/beneficials.ts#cropRelevantBeneficialSuppression#beneficialSuppression#cropRelevantPestIds

## Evidence labels

**source-verified** throughout; no **runtime-probed** claim.

## Stage-specific finding

- **M-61-1 (Medium):** missing active-pest narrowing at settlement.
