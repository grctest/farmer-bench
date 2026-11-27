# Stage 3 — Noisy sightings

## Question

Does `wildlifeObservation` add bounded noise without publishing the hidden draw?

## Intended contract

`lat.md/precision-agronomy.md#Vertebrate pests:59-71`: agents see noisy sightings; hidden pressure stays private.

## Evidence

- **Source-verified:** `src/farmbench/engine/wildlife.ts#wildlifeObservation:227-260` reads `truth = wildlifePressure(...)` at `:233`, applies noise and clamps to `[0,1]`; the comment at `:236` documents the intentional omission of hidden truth. Its only live caller is `tools/registry/wildlife.ts#scout_wildlife:58` plus a bounded history append via `recordWildlifeObservation:668-704`.
- **Runtime-probed (engine-level, day 180, cropped field):** seed 1 truth `{deer:.15,goose:.25,crow:.09,vole:0,rabbit:0}` → noisy `{deer:0,goose:.5,crow:0,vole:.03,rabbit:0}`; seed 2 truth `{deer:.3,goose:.08,crow:.01,vole:0,rabbit:0}` → noisy `{deer:.1,goose:.19,crow:0,vole:.14,rabbit:0}`. Both observations differ from truth, stay in `[0,1]`, and repeat identically for the same seed/day/field.
- **Runtime-probed (dispatcher, day 8):** `scout_wildlife` returned per-species values and a 2,500¢ charge; `get_wildlife_status` returned `observedPressure`/`lastObservation` only.

## Verdict

**Works.** Sightings are noisy, bounded and deterministic; no hidden values returned. No finding at this stage.
