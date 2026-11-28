# Stage 1 — Orientation: regime label and catalog-backed outlook

Purpose: the agent reads the current year's regime before choosing crops and planting dates. **Verdict: data is published correctly; the tool description is stale.**

## Design intent

`lat.md/weather.md#Weather and climate#Climate regimes`:37-41 documents catalog-backed regimes; `lat.md/information-programs.md#Advice and rumours`:9 and `#Information dating`:47 frame the outlook as dated information. `lat.md/tool-catalog.md#Info, compliance, and systems`:49 lists the systems tools.

## Source verification

- `tools/registry/advanced-systems.ts:1791-1816` `get_climate` returns `regime`, `history`, `definition` (resolved from `context.catalog.climate.regimes` by `regimeId`), `lastUpdateYearIndex` and `lastUpdateDay` `[source-verified]`.
- `weather.ts:1011-1055` `advanceClimateState` gives year 0 a real regime; the "empty in neutral year zero" wording at `advanced-systems.ts:1800` contradicts it `[source-verified]`.

## What works

The agent can see the active regime kind, bounded history, the matching catalog definition and the last update stamp through a registered read-only tool. The definition is genuinely catalog-backed in seeded runs.

## What is broken or missing for an AI agent

- **M4:** the stale description tells the agent the regime is empty in year zero, so it may discount the most important planning signal `[source-verified]`.

## How to fix

Rewrite the `get_climate` description as specified in `findings-and-fixes.md` M4.

## Evidence

All statements `[source-verified]` from current source. No `[runtime-probed]` evidence.
