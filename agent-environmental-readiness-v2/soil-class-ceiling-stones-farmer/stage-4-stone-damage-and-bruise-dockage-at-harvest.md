# Stage 4 — Stone damage and bruise dockage at harvest

**Question:** do stones actually damage work and dock quality at settlement? **Verdict: works for stone-sensitive crops; narrow crop coverage.**

## Design intent
`lat.md/enterprise-economics.md#Varieties and soil grading` says `stoneDamageProbability` prices stone damage; `lat.md/crops.md#Yield and harvest` covers grade/value settlement.

## What works
- `stoneLoad` is initialized from texture with a seeded draw for every opening field (`src/farmbench/engine/scenario.ts:442-445`; `src/farmbench/engine/soil-grading.ts:147-159`), and is observable (`src/farmbench/tools/registry/observability.ts:276`).
- `stoneBruiseDockagePct` (0–12%) is applied at harvest to both `settledValueFactor` and delivered quantity for stone-sensitive crops (`STONE_SENSITIVE_CROPS = {potato, sugar_beet}`) (`src/farmbench/engine/crop-completion.ts:911-913,1087-1108`; `soil-grading.ts:161-188`).
- `stoneDamageProbability` (0–0.3) drives a seeded damage roll at harvest with a recorded outcome (`crop-completion.ts:1253-1266`).
- Stone is included in the NAV environmental adjustment (`src/farmbench/engine/scoring.ts:311-327`) and a `compaction_stone` counterfactual exists (`src/farmbench/runner/lifecycle-drivers-environmental.ts:6-13`).

## What is broken for an AI agent
- Dockage applies **only** to potato and sugar beet (`crop-completion.ts:911`). If the fixed-seed driver plants corn/soy, the stone-load signal never changes cash/NAV through harvest; only the generic NAV adjustment remains. The agent has no tool guidance tying `stoneLoad` to a crop choice or a stone-picking action on the public surface.
- `stoneQualityFactor` (`soil-grading.ts:161-170`) is uncalled, so the "root crops pay full dockage" 1.5× sensitivity is implemented inline at `crop-completion.ts:911` rather than through the published helper — a maintainability/traceability gap, not a functional one.

## How to fix
1. Route harvest settlement through `stoneQualityFactor(stoneLoad, cropId)` so the published sensitivity is the single source, and expose `stoneBruiseDockagePct`/damage probability in `get_field_status` with an `enablingTool` (e.g. a stone-picking work order) if such an action exists.
2. Add a seeded counterfactual with a stone-sensitive crop on a high-stone-load field proving the dockage reaches cash and NAV.
