# Stage 2: Profiles — beneficial-insects-farmer

## Stage verdict

Fully functional (source-verified); prior M-61-2 closed.

## Scope

Discover each beneficial's target pests, efficacy, cost, persistence, species/crop fit and trade-offs before spending.

## Evidence matrix

| Gate | Current source | Evidence |
|---|---|---|
| Exposed | Profiles published in `buildObservation` | source-verified |
| Reachable | Available with no purchase prerequisite | source-verified |
| Executed | Read-only projection | source-verified |
| Effective | Same `BENEFICIAL_PROFILES` authority drives cost, targets, efficacy and settlement | source-verified |
| Observable | Profile bands and costs in observation | source-verified |
| Settled | No direct settlement | source-verified |
| Repeatable | Stable | source-verified |

## Positive path

An agent compares profiles and chooses one matched to the field's pest guild before release.

## Negative / guard path

Unknown beneficial ids are refused at release (`UNKNOWN_PRODUCT`); no caller-supplied efficacy is accepted.

## Exact source citations

- src/farmbench/engine/observe.ts (beneficials profile projection)
- src/farmbench/engine/beneficials.ts#BENEFICIAL_PROFILES#isBeneficialId

## Evidence labels

**source-verified** throughout; no **runtime-probed** claim.
