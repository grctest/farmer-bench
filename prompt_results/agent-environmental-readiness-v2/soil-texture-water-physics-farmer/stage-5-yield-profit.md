# Stage 5 - Yield and profit

Question: does a fixed-seed 365-day year make texture-driven water physics consequential?

## Design intent

Textured water holding should change yield and therefore profit: a sandy field dries out and stresses sooner, a clay field holds water but may waterlog.

## What works

- The ET-deficit path converts actual vs potential ET into a yield factor, and actual ET depends on the soil's stored water, which is texture-bounded.
- `soilClassYieldMultiplier` is applied at planting (`src/farmbench/engine/crop-completion.ts:810`) so the inherent class ceiling reaches yield potential.
- Whole-field harvest settlement applies `soilGradingQualityFactor` including compaction and lime drag (`src/farmbench/engine/crop-completion-harvest.ts:699`); zoned harvest does not (`src/farmbench/engine/crop-zones.ts:991-1216`), so the drag is absent on the default zoned path.
- Fixed-seed runs are deterministic, so two textures can be compared.

## What is broken or missing for an AI agent

- There is no counterfactual artifact that runs the same seed with different textures and reports the profit difference, so the claim that texture physics is consequential is not demonstrated in-run.
- Because `waterStress` and the ET-deficit path can disagree (stage 3), the agent's visible signal may not match the scored outcome.
- Texture-driven irrigation need is not surfaced (stage 4), so the agent cannot convert the physics into an action.

## How to fix

- Add a lifecycle counterfactual across textures for one seed and print NAVs.
- Align the agent-facing stress readout with the settlement authority.
- Expose texture-aware irrigation need so the physics can be acted on.
