# Stage 8 — Beneficial and wildlife interaction

## Scope

Verify `beneficialSuppression` / `cropRelevantBeneficialSuppression` and `wildlifeFieldFactor` reach the same pressure, and that `beneficialFieldFactor` is advisory, not settlement.

## Trace

| Element | Source | Detail |
|---|---|---|
| Beneficial profiles | `beneficials.ts:19-45` | targets are `soybean_aphid`, `corn_rootworm`, `two_spotted_spider_mite` — **no profile targets `gray_leaf_spot`** |
| Live settlement suppression | `beneficials.ts:464-487` `cropRelevantBeneficialSuppression`; consumed by `agronomy.ts:1755-1772, 2270-2273` via `fieldPestSuppression` with the pressured profile ids from `pestProfileIdsForPressure` | live; returns 1 when no active release targets a pressured guild |
| Live wildlife | `wildlife.ts:595-625` `wildlifeFieldFactor` → `agronomy.ts:1777, 2275` → `fieldPestQuality` `withWildlife` | live; 1 without the opt-in seam |
| Scouting helper | `field-work.ts:799-804` calls `beneficialFieldFactor(field, clock, profile.id)` for the advisory quality read | advisory only |
| Tool | `release_beneficials` (field_work, M/A/E, order 24.6) → `releaseBeneficials` → `beneficialTargetsCrop` gate | reachable but cannot target gray leaf spot |

## Gaps

- **GLS-08 (Medium)** — Gray leaf spot has no biological-control option. `BENEFICIAL_PROFILES` contains only insect targets, so `cropRelevantBeneficialSuppression` and `beneficialSuppression` return exactly 1 for `gray_leaf_spot`. The observation/alert path can only ever name `spray_field`. That is a real coverage gap for the "beneficial release" enabling path the prompt asks about, though it does not corrupt state.
- **GLS-08 (secondary)** — the scouting read uses `beneficialFieldFactor(field, clock, profile.id)`. When the selected profile is `gray_leaf_spot` (a disease), an active release targeting `corn_rootworm` is ignored (returns 1), while settlement's `cropRelevantBeneficialSuppression` iterates every pressured guild and would credit that release. Scouting and settlement disagree about the same beneficial factor.
- `wildlifeFieldFactor` is neutral (exactly 1) unless the opt-in wildlife seam exists; it is a generic quality multiplier, not a gray leaf spot interaction. Correctly live but not disease-specific.

## Evidence matrix

| Gate | Verdict |
|---|---|
| `cropRelevantBeneficialSuppression` live at settlement | pass |
| `beneficialSuppression` live at settlement | pass |
| `wildlifeFieldFactor` live at settlement | pass (opt-in neutral) |
| `beneficialFieldFactor` advisory in scouting | pass |
| Beneficial can suppress gray leaf spot | **fail** — no target profile |
| Scouting/settlement suppression agree | **fail** for a non-disease release on a disease-selected profile |

## Status

- Evidence class: `source-verified` only; runtime not probed.
- Outcome: **Partially functional** — the two suppression paths are live but inert for this entity and the scouting read can disagree with settlement.
