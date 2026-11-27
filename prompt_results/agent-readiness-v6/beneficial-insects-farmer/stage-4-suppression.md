# Stage 4: Suppression — beneficial-insects-farmer

## Stage verdict

Not functional for single-release suppression (source-verified)

## Scope

Active releases through pest-specific suppression, crop quality, agronomy ticks, harvest yield and settlement; non-target guilds must not be accidentally suppressed; strongest-efficacy math and no-release factor exactly one.

## Evidence chain

| Layer | Current source | Evidence label |
|---|---|---|
| Registry entry + phase | No dedicated suppression tool; `fieldPestQuality` is consumed by a field-work read and `createAgronomySystem` | source-verified |
| Provider schema / fallback / aliases | Read-only quality keys; no caller-supplied suppression factor | source-verified |
| Dispatcher validation | Read-only | source-verified |
| Handler | `get_field_status`-style read calls `fieldPestQuality(..., beneficialFieldFactor(field, clock, profileId))` for one profile | source-verified |
| Engine mutation | `fieldPestSuppression` min-reduces `beneficialSuppression` over all three guild ids and passes the result to `fieldPestQuality`; `withBeneficials` uses `1 - (1 - quality) * factor` | source-verified |
| Scheduler / Night caller | `createAgronomySystem` calls `fieldPestSuppression` each Night for each planted field | source-verified |
| Persisted state / invariants | Releases persist with dates; suppression is computed from state | source-verified |
| Observation / alert | `release_beneficials` reports `suppression` from the first target only, which can disagree with live quality (H-61-1) | source-verified |
| Ledger / NAV / scoring | Quality changes yield/grade at harvest and thus sale cash and NAV | source-verified |

## Positive path

If releases cover every published target guild (e.g. lady beetle + parasitic wasp + predatory mite), `fieldPestSuppression` drops below 1 and improves crop quality and yield.

## Negative / guard path

**H-61-1:** a single release (e.g. `lady_beetle`, `efficacy 0.35`) yields `beneficialSuppression` 0.65 for `soybean_aphid` but 1 for `corn_rootworm` and `gray_leaf_spot`; the min across all three is 1, so `fieldPestQuality` is unchanged while the tool result advertises `suppression: 0.65`. Non-target guilds are correctly left unsuppressed, but the advertised benefit is not realised. No-release factor is exactly 1 as documented.

## Exact source citations

- src/farmbench/engine/agronomy.ts#fieldPestSuppression#fieldPestQuality#createAgronomySystem
- src/farmbench/engine/beneficials.ts#beneficialSuppression#beneficialFieldFactor#BENEFICIAL_PROFILES#MIN_SUPPRESSION
- src/farmbench/tools/registry/field-work.ts#release_beneficials
- src/farmbench/engine/pests.ts#pestQuality

## Evidence labels

**source-verified** for all traced rows. No **runtime-probed** claim.

## Stage-specific findings

- **H-61-1 (High)** — single-release suppression is advertised but does not reach live crop quality.
