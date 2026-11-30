# Stage 3 — Intervention

**Verdict: Reachable and real, but it moves the timing factor rather than the persisted pressure.**

## Design intent

`lat.md/crops.md#Yield and harvest` and `lat.md/precision-agronomy.md#Pest pressure` imply a timely protectant should change the blighted lot's outcome, not merely emit advice.

## What works

- [source-verified] `spray_field` is a real work order (`tools/registry/field-work.ts:218+`); completion stamps a `spray_field` effect with `productId`/`lastProgressTick`, read back at harvest (`crop-completion-harvest.ts:886-908`).
- [source-verified] `potatoBlightTimingAdjustment` (`crop-quality.ts:1669-1703`) pays only when the spray completion ordinal falls inside the recorded flowering humidity window (`floweringOrdinal ± ~10/+14 days`, computed in `crop-completion.ts:1151-1178`); in-window pressure 0.8 returns value factor **0.92 / US No. 2**, out-of-window returns **0.60 / sample**.
- [source-verified] `recentFungicide` and `sprayEfficacy` also reduce the generic pest-quality haircut in the same nightly agronomy pass (`agronomy.ts:1115-1165`), so spraying is not inert.
- [runtime-probed] The two adjustment branches above were executed directly; they differ as stated.

## What is broken or missing for the agent

- [source-verified] `potatoBlightPressure` itself takes only weather/stage/history (`crop-quality.ts:50-56`) — there is no spray or variety-resistance argument. A protective spray therefore leaves the displayed `blightPressure` unchanged (P-01).
- [source-verified] No `resistantVariety` factor reaches the blight path: `varieties.ts#yieldPotentialFactor` is generic and `potatoBlightQuality` reads pressure alone (`crop-quality.ts:93-96`). The prompt's "resistant variety" lever is not exposed for this pathogen chain (P-01, narrowed).

## How to fix

- At spray completion, persist `protectedPressure = pressure × (1 - efficacyFactor)` and the completion ordinal on `field.cropQuality`; have `potatoBlightQuality` prefer that protected value, and publish it in `scout_field` (P-01).
- If variety resistance is in scope, add a `blightResistance` field to the potato variety profile and pass it as a multiplier into `potatoBlightPressure` (P-01).

## Renewal (current source)

Renewed 2026-11-30 against current `src/`: agronomy.ts:1094 pressure is live; intervention feedback remains open (Medium-High).
