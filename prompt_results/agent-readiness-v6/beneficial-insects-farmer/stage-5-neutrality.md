# Stage 5: Neutrality — beneficial-insects-farmer

## Stage verdict

Partially functional (source-verified), with Low L-61-2.

## Scope

Fields without releases, expired releases, winter/year rollover and absent greenhouse seams remain neutral and replay-stable.

## Evidence matrix

| Gate | Current source | Evidence |
|---|---|---|
| Exposed | Neutral factors are published as 1 | source-verified |
| Reachable | No-release fields need no seam | source-verified |
| Executed | `beneficialFieldFactor`/`cropRelevantBeneficialSuppression` return 1 with no active release | source-verified |
| Effective | Expired releases filtered by `isActiveBeneficialRelease`; no-release factor exactly 1 | source-verified |
| Observable | Neutral readouts disclosed | source-verified |
| Settled | No phantom suppression settles | source-verified |
| Repeatable | Field records are year-aware; greenhouse counter is not | source-verified |

## Positive path

An expired field release stops suppressing; a field with no releases stays neutral across a year boundary.

## Negative / guard path

**L-61-2:** under-cover `beneficialReleases` is an undated counter capped at 6 that never decays or resets, so an old greenhouse purchase suppresses disease indefinitely.

## Exact source citations

- src/farmbench/engine/beneficials.ts#isActiveBeneficialRelease#beneficialFieldFactor
- src/farmbench/engine/greenhouse-climate.ts#greenhouseDiseaseFactor#advanceGreenhouseNight

## Evidence labels

**source-verified** throughout; no **runtime-probed** claim.

## Stage-specific finding

- **L-61-2 (Low):** greenhouse persistence without decay/reset.
