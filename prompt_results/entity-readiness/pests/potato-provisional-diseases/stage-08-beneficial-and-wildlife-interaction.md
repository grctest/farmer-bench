# Stage 8 — Beneficial and wildlife interaction

## Scope

Whether `beneficialSuppression`/`cropRelevantBeneficialSuppression` (the live path) and
`wildlifeFieldFactor` interact with the same pressure, and whether `beneficialFieldFactor` is
treated as advisory rather than settlement.

## Evidence matrix

| Gate | Result | Evidence | Class |
|---|---|---|---|
| Benficial profiles published | PASS | `BENEFICIAL_PROFILES` (`beneficials.ts:21-60`): lady_beetle, lacewing, parasitic_wasp, predatory_mite with targets, efficacy, cost, persistence | source-verified |
| Live suppression path | PASS | `cropRelevantBeneficialSuppression` (`beneficials.ts:464`) called from `agronomy.ts#fieldPestSuppression:882`, feeding `fieldPestQuality` (`agronomy.ts:1760`); `MIN_SUPPRESSION = 0.4` at `beneficials.ts:63` | source-verified |
| Entity interaction (targets potato_pvy/blackleg) | **FAIL** | No `BENEFICIAL_PROFILES.targetPestIds` includes `potato_pvy` or `potato_blackleg` (or `potato_late_blight`) | source-verified |
| `cropRelevantPestIds('potato')` includes provisional ids | PASS | `beneficials.ts:439-445` returns all profiles with cropIds containing `potato`, including PVY/blackleg — this can make `beneficialTargetsCrop` think a crop has relevant guilds | source-verified |
| Active pressure list supplied to suppression tools | **PARTIAL** | `pestProfileIdsForPressure` (`pests.ts:627-665`) filters `provisional === true` out and only keeps a persisted id if one exists; so provisional pressure never narrows a beneficial release | source-verified |
| `beneficialFieldFactor` treated as advisory, not settlement | PASS | Used only by `scout_field` (`field-work.ts:799`) as a scouting read; settlement uses `cropRelevantBeneficialSuppression` via agronomy | source-verified |
| Wildlife live and shared | PASS | `wildlifeFieldFactor` (`wildlife.ts:595`) called from `agronomy.ts:1777` and `agronomy.ts:2275` (plus the wildlife status read `registry/wildlife.ts:219`); `economicThresholdForSpecies` uses `economicThresholdPressure` (`wildlife.ts:419`) | source-verified |
| Wildlife + pest interaction | PASS | `fieldPestQuality` multiplies `wildlifeFactor` into quality (`agronomy.ts:1062-1125`) | source-verified |

## Trace

- `release_beneficials` (`field-work.ts:1876`) → `beneficialTargetsCrop` (uses
  `cropRelevantPestIds`) → `releaseBeneficials` (charges ledger, stores field record).
- Tick: `fieldPestSuppression(field, cropId, clock, activePestIds)` is called by agronomy with
  `pestProfileIdsForPressure(...)`, which excludes provisional ids → `cropRelevantBeneficialSuppression`
  returns 1 for potato.
- Scouting: `beneficialFieldFactor(field, clock, profile.id)` is called with the selected profile
  (PVY at emergence) → no beneficial targets PVY → factor 1.

## Stage verdict

**Partially functional** — the biological control and wildlife mechanisms are live and shared, but
neither can interact with the provisional potato disease profiles; there is no biological path for
this entity.
