# Stage 5 — Advanced tools: are regime controls reachable on the public surface?

Purpose: verify the agent can read and act on the regime through registered tools. **Verdict: a read tool is exposed; there is no planning or regime-control tool.**

## Design intent

`lat.md/tool-domains.md#Registry groups`:9 and `#Schema fallbacks`:47; `lat.md/tool-catalog.md#Info, compliance, and systems`:49.

## Source verification

- `advanced-systems.ts:1791-1816` defines `climateTool` (`get_climate`, action `get_regime`, read-only) and `:1918-1939` `advancedSystemsToolEntries` includes it `[source-verified]`.
- A grep for `get_climate_plan`, `climate_plan` or regime-plan tools across `src/farmbench` and `lat.md` returns nothing (L8) `[source-verified]`.

## What works

The agent can read the regime label, history and catalog definition before planning, and the tool is registered on the public surface with schema fallbacks from `tool-domains.md`.

## What is broken or missing for an AI agent

- **L8:** no tool converts the regime definition into a crop/planting-date sketch; the agent must infer implications from raw `growing_season_shift_days` and `precipitation_multiplier` `[source-verified]`.
- **M4:** the read tool's own description undercuts the signal by saying year zero is empty `[source-verified]`.

## How to fix

Add a read-only `get_climate_plan` with an `enablingTool: 'plant_field'` hint, and fix the description. See `findings-and-fixes.md` L8, M4.

## Evidence

All statements `[source-verified]` from current source. No `[runtime-probed]` evidence.
