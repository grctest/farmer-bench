# Verification

## Method

- Read the prompt contract and the current `lat.md` design docs relevant to disposal, waste, livestock, tool plumbing and invariants.
- Traced each stage from the public registry entry through `TOOL_REGISTRY`/`exportToolSchemas`, `availableToolsForState`, `validateToolArgs`/`normalizeToolArgKeys`, the handler, the engine mutation, the Night caller, the observation, the ledger and the invariants, using the exact symbols named by the prompt.
- No source, test, catalog, configuration or `lat.md` file was modified.
- No `bun test`, full check chain, dispatcher probe or live model provider was run.

## Evidence classes used

| Class | Count |
| --- | --- |
| source-verified | all material claims |
| committed-artifact | 0 |
| runtime-probed | 0 |
| historical | prior DS ids only |

## Run parameters

None: no run was executed. The horizon referenced for context is 365 days / 1,460 ticks (`src/farmbench/core/calendar.ts#TICKS_PER_CROP_YEAR`) and the only ruleset is `realism_v1` (`src/farmbench/engine/run-config.ts#resolveRunConfig`). Seed, opening scenario and NAV are therefore not claimed.

## What was not verified

- Runtime behaviour of `advanceDisposalCompounding`, the waste inspection passes, and the disposal tools: **not re-probed**. Findings F1-F8 are established from source (schema absence, caller wiring, arithmetic), not from execution.
- Profitability of the persona over a 365-day season: not established.
- Whether committed reference artifacts still match today's source: not checked; committed artifacts are dated evidence only.

## Environment limits

None encountered; no EIO errors on the paths read.
