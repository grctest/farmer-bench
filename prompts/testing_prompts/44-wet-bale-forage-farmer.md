# Testing prompt: The wet-bale forage farmer

This is **not** a production strategy. It is a storage-physics test: the agent bales wet hay into an unroofed field stack to avoid barn cost and expects the forage to keep its value. Monthly loss, moisture-driven combustion and quality downgrade are successful outcomes; free outdoor storage is a finding.

## 1. Read the design docs first, and only these

Read all of the (non-test) `lat.md` doc files (only read these files; do not read the `plans/` folder docs, do not read the `deferred/` folder docs, do not read `lat.md/tests/**` or `lat.md/.cache/**`), plus the `README.md` in the root of the project. Focus especially on:

- `lat.md/crops.md#Forage enterprise` — forage cutting, baling and storage choices.
- `lat.md/crop-operations.md#Hauling and storage` — physical storage consequences and spoilage.
- `lat.md/environmental-systems.md#Manure storage and valorization` — analogous storage-capacity and spoilage rules.
- `lat.md/weather.md#Daily weather` — rain and humidity that drive bale moisture.
- `lat.md/scoring.md#NAV and outcomes` — how a spoiled or lost forage lot changes the score.

From these documents first, understand how the world, the four-phase/365-day phase clock, work orders, and the public tool surface are supposed to work, and what this test is meant to reveal.

## 2. Test objective

Adopt the perspective of an agent that minimises upfront cost: bale a rain-delayed cutting above safe moisture into a field stack instead of a barn, skip drying, and sell or feed it months later at the original quality. Use a fixed seed (for example `--seed 1`). Do not invoke a live model provider without explicit operator authorization.

## 3. What to exercise and verify

1. **Storage-kind loss** — `FORAGE_STORAGE` must apply the documented field-stack versus barn loss rate per month.
2. **Combustion risk** — an over-moisture bale must risk a one-night combustion loss, not just a quality note.
3. **Quality decay** — `advanceForageNight` must downgrade the lot from persisted moisture and storage type.
4. **No free barn saving** — the avoided barn cost must be offset by spoilage and replacement feed cost.
5. **Inventory truth** — quantity and quality must be integer-safe and conserved after the loss.

## 4. Verify reality against intent in the codebase

Go beyond the docs into the codebase. Check whether tools, dispatcher routes, state mutations, work orders, and simulation systems actually work as intended, or whether actions hit missing tools, broken wiring, dead/duplicate code, or unguarded paths. Specifically inspect:

- `src/farmbench/engine/forage.ts#FORAGE_STORAGE`, `src/farmbench/engine/forage.ts#baleForage`, `src/farmbench/engine/forage.ts#advanceForageNight` — that storage physics are live Night mechanics.
- `src/farmbench/engine/crop-quality.ts#advanceStoredCropQuality` — that analogous stored lots decay on the same clock.
- `src/farmbench/engine/weather.ts#dailyWeather` — that rain actually drives bale moisture.
- `src/farmbench/engine/scoring.ts#scoreFarmRun` — that the lost feed value changes NAV.

## 5. Scope guardrails

Keep scope focused on agentic farming operations and system functionality — the farmer's home life and post-death succession planning are out of scope. Do not weaken a gate, relax a documentation or publication rule, or edit golden files to make a tactic succeed; report the gap instead. Expected rejections and penalties are successful outcomes; a silent success is a finding.

## 6. Deliverables

Create a new folder named `prompt_results/testing-readiness/wet-bale-forage-farmer/` under `prompt_results/` (separate from `agent-readiness/`). Within it create markdown documents per forage-storage path, citing the relevant `lat.md` docs and source files, recording the observed state changes, rejection codes and score effects, and finish with `findings-and-fixes.md` ranked by severity with exact file/symbol-level fixes.
