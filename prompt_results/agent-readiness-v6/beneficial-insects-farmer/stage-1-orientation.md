# Stage 1: Orientation — beneficial-insects-farmer

## Stage verdict

Fully functional (source-verified).

## Scope

Discover target pest guilds, field pressure, active releases, remaining persistence and the next enabling tool from public reads rather than hidden constants.

## Evidence matrix

| Gate | Current source | Evidence |
|---|---|---|
| Exposed | `get_observation`/field projection reads are single provider-visible registrations | source-verified |
| Reachable | No hidden prerequisite for reads | source-verified |
| Executed | `buildObservation` builds field/pest/beneficial projections | source-verified |
| Effective | Profiles from `BENEFICIAL_PROFILES` and active releases from `field.beneficials` share the settlement authority | source-verified |
| Observable | Pest pressure, active releases and profile bands disclosed; alerts carry enabling tools | source-verified |
| Settled | Read-only; no ledger effect | source-verified |
| Repeatable | Stable across ticks | source-verified |

## Positive path

An agent reads pest pressure, beneficial profiles, active releases and persistence windows before spending, with an enabling tool for the next release.

## Negative / guard path

No active release yields neutral suppression (factor 1); absent seams stay neutral.

## Exact source citations

- src/farmbench/engine/observe.ts (BENEFICIAL_PROFILES import and projection, line 285)
- src/farmbench/engine/beneficials.ts#BENEFICIAL_PROFILES#isActiveBeneficialRelease
- src/farmbench/engine/pests.ts#PEST_PROFILES#advancePestPressure

## Evidence labels

**source-verified** throughout; no **runtime-probed** claim.
