# Stage 1 — Orientation (v4)

## Intended behavior

`lat.md/livestock.md#Livestock`, `lat.md/livestock-systems.md`, and `lat.md/agent-readiness.md#Final remediation pass` describe an agent that can see herd state, care-due reasons and profit levers before acting. `src/farmbench/engine/observe.ts#buildObservation:1110` is the publisher; `src/farmbench/engine/poultry.ts#poultryAlerts:446` is the poultry-specific alert feeder. `src/farmbench/engine/profit-opportunities.ts` carries the `poultry` lever.

## Current state

**Works (source-verified, runtime not re-probed).** Poultry alerts (hatch, place, molt, shell, light) are emitted by `poultryAlerts` (`poultry.ts:446-506`) and folded into `buildObservation`; the `poultry` profit lever is published through `src/farmbench/engine/profit-opportunities.ts`, and `HerdObservation` includes `productUnits`/`avgWeightKg` (`observe.ts`). Fallback schemas expose real tool arguments via `src/farmbench/tools/input-schema-fallbacks.ts#COMMON_TOOL_ARG_KEYS`, so a schema-driven agent can call `manage_poultry`/`buy_livestock` without guessing (CF-1, CF-12 fixed). Provider guidance for reflection and round budgets is in `src/farmbench/providers/prompt.ts`.

**Broken/missing.** CF-21 (Low, still-open): `lat.md/livestock.md:41` still says `advanceLayerProgramNight` "applies photoperiod and molt multipliers to accrued egg units", which has not been true since the v3 CF-9 fix — the multiplier now applies to daily accrual through `src/farmbench/engine/poultry.ts#layerProductionFactor:375-386` and the live tick. `lat.md/tool-catalog.md#Field and animals` also still omits the poultry tool group, and the prompt names `manage_species_detail` where the shipped tool is `register_species_detail` (`src/farmbench/tools/registry/species-husbandry.ts`). This is documentation drift only; no tool is missing from the dispatcher.

## Fix

Parent-agent edit to `lat.md/livestock.md`, `lat.md/tool-catalog.md` and the prompt. This audit writes only inside `agent-readiness-v4/chicken-farmer/`.

## Verdict

Orientation is functional and truthful at runtime; only prose drift remains.
