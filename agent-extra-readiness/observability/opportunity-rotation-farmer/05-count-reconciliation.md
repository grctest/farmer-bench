# Stage 5 — Count reconciliation

## Question

Does the doc's stated opportunity count match the number the source and the tools actually show?

## Intended contract (docs)

`lat.md/tools.md#Observations` (line 25) states "a bounded `opportunities` list (up to **four**)". `lat.md/agent-readiness.md#Adaptive strategy-switching farmer` (line 83) repeats "up to four opportunities". The prompt's suspected seam predicted "doc says four while the source uses eight".

## What works

- The probe reconciles all three counts without ambiguity: `catalog_levers: 48`, `observed_observation_max: 8`, `get_profit_levers_returns: 37` (opening). The source constant is `src/farmbench/engine/observe.ts#MAX_OBSERVED_OPPORTUNITIES:45 = 8`.
- The entry shape matches the doc exactly: each observation opportunity carries `tool`, `label`, `requires` (`buildObservation:1217-1221`).

## What is broken or missing for an AI agent

- **The documented count is wrong.** The doc says four, the source caps at eight, the catalog holds 48, and the discovery tool returns 37 at opening / 40 after the pivot. This is a documentation drift, not a functional failure — the prompt's "doc four / source eight" suspicion is confirmed, but the associated "rotation impossible" conclusion is false: rotation is demonstrably live.
- A stale cross-reference compounds it: `lat.md/agent-readiness.md#Adaptive strategy-switching farmer:83` still asserts the four-item slice never rotates. Any agent grounding on these docs will under-budget the feed and may wrongly conclude opportunities are static.
- The doc does not state that `get_profit_levers` is the full (untruncated) view, so an agent cannot know that 29 levers are hidden from the default observation at opening.

## Fix

1. Update `lat.md/tools.md#Observations` to say "up to eight" and name `MAX_OBSERVED_OPPORTUNITIES`; state the 48-entry catalog size and that `get_profit_levers` returns all currently available levers (37 at opening) with `focus` filtering.
2. Correct the stale note in `lat.md/agent-readiness.md#Adaptive strategy-switching farmer` to record that rotation is now live via relevance ranking, with the remaining tie-break/coverage caveats from stages 3–4.
3. Add a regression test asserting the observation slice is `<= MAX_OBSERVED_OPPORTUNITIES` and that `get_profit_levers` length `>=` the observation length.

## Evidence citations

`lat.md/tools.md#Observations:25`; `lat.md/agent-readiness.md#Adaptive strategy-switching farmer:83`; `src/farmbench/engine/observe.ts#MAX_OBSERVED_OPPORTUNITIES:45`, `#buildObservation:1215-1222`; `src/farmbench/engine/profit-opportunities.ts#PROFIT_OPPORTUNITIES:16-307`; probe fields `stage5_count`, `stage2_source.catalog_levers`, `stage1_exposure.levers_call.count`.
