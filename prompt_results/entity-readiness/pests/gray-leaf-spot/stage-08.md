# Stage 8 — Beneficial and wildlife interaction

**Result: partially functional.** Evidence class: **source-verified**.

## Evidence matrix

| Gate | Evidence | Class | Pass |
|---|---|---|---|
| Exposed | `beneficials.ts#beneficialSuppression` (356-379), `#cropRelevantBeneficialSuppression` (331-353), `#beneficialFieldFactor` (279-299); `wildlife.ts#wildlifeFieldFactor` (504+); `release_beneficials` tool (`field-work.ts:1724`), `scout_wildlife`/`install_wildlife_control`/`get_wildlife_status` (`tools/registry/wildlife.ts:31,134,183`). | source-verified | yes |
| Reachable | A paid `release_beneficials` call requires a crop with a targeted guild (`beneficialTargetsCrop`, `beneficials.ts:315-322`); for corn, only insect-targeting profiles pass. | source-verified | yes |
| Executed | Live settlement path `agronomy.ts#fieldPestSuppression:844-859` → `cropRelevantBeneficialSuppression` with active pest ids (`:1715-1741`); `wildlifeFieldFactor` applied at `:1742`. Advisory `beneficialFieldFactor` used only by `scout_field` (`field-work.ts:790`). | source-verified | yes |
| Effective | For GLS: `BENEFICIAL_PROFILES` targets `soybean_aphid`, `corn_rootworm`, `two_spotted_spider_mite` only (`beneficials.ts:21-54`); `beneficialSuppression(field,'gray_leaf_spot',...)` returns **1**, so no beneficial suppresses this disease. `wildlifeFieldFactor` is an independent vertebrate damage factor, not GLS pressure. | source-verified | **no (for GLS specifically)** |
| Observable/recoverable | `activeBeneficialReleaseView` discloses id/targets/days/suppression (`beneficials.ts:246-275`); `get_wildlife_status` exposes `fieldDamageFactor` (`tools/registry/wildlife.ts:219`). | source-verified | yes |
| Settled/durable | Active releases are capped at 6/field and winter-killed (`isActiveBeneficialRelease:75-84`), releasing a second season cleanly; `MIN_SUPPRESSION=0.4` floors suppression (`beneficials.ts:63`). | source-verified | yes |
| Repeatable/economical | Both helpers return exactly 1 with no active seam, keeping non-release runs bit-identical. | source-verified | yes |

## Complete trace

- **Public tool / action / schema:** `release_beneficials` (field_work) and the
  wildlife trio; all single registrations, phase-gated, with schemas listing
  `beneficialId`, `fieldId`, species/control ids.
- **Registration / availability predicate:** `fieldWorkToolEntries` /
  `wildlifeToolEntries`; `availableToolsForState` applies only phase/domain
  gates; no hidden GLS-specific state.
- **Handler / engine mutation:** `releaseBeneficials` charges the ledger,
  decrements an optional input lot and stores a capped field record
  (`beneficials.ts#releaseBeneficials`); `installWildlifeControl` charges and
  stores a control; `beneficialTargetCrop` refuses incompatible releases before
  any write.
- **Scheduler / Night caller:** suppression is read on the agronomy tick, not a
  scheduled action; `beneficialExpiryAlerts` publishes expiry
  (`observe-views.ts:5051`).
- **Persisted state / invariants:** `field.beneficials[]`,
  `field.wildlife`; bounds checked under the optional seams.
- **Observation / alert:** `get_field_status` / `get_wildlife_status` expose the
  factors and enabling tools; the GLS threshold alert names `spray_field`, not
  a beneficial release, which is honest given no disease-targeting agent.
- **Ledger / NAV settlement:** beneficial purchase posts real cash; suppression
  reduces `fieldPestQuality`'s loss only for targeted guilds — inert for GLS.
- **Exact source symbols:** `src/farmbench/engine/beneficials.ts#cropRelevantBeneficialSuppression`,
  `#beneficialSuppression`, `#beneficialFieldFactor`,
  `src/farmbench/engine/wildlife.ts#wildlifeFieldFactor`,
  `src/farmbench/engine/agronomy.ts#fieldPestSuppression`.
- **Evidence class:** source-verified.

## Findings

GLS-06 (Low): the documented "release a beneficial" alternative cannot suppress
gray leaf spot because no beneficial profile targets a disease. The live path is
correctly wired for insects; for this entity the only effective treatment is a
fungicide spray. Fix/scope decision in
[findings-and-fixes.md](findings-and-fixes.md). `beneficialFieldFactor` is
correctly advisory-only (`field-work.ts:790` scouting read), not a settlement
authority — this matches the prompt's requirement.
