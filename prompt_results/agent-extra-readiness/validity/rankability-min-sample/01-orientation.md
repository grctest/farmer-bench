# Stage 1 — Orientation

## Intent from the design docs

`lat.md/scoring.md#Rankability and validity gates` states that only clean completed and bankrupt outcomes rank and that `MIN_RANKED_ATTEMPTS` guards small-sample publication. `lat.md/glossary.md` defines *rankable* as "eligible for leaderboards per scoring#Rankability and validity gates". `lat.md/cli-commands.md#Leaderboard and reports` says the leaderboard command filters through that contract. A farmer-agent should therefore be able to discover, before acting: the rankable outcome set, the minimum ranked sample, and how to read a leaderboard.

## What is exposed

- `src/farmbench/runner/rankability.ts` publishes `RANKABLE_OUTCOMES`, `MIN_RANKED_ATTEMPTS`, `isRankable`, `shouldExcludeFromRanking`, `requiresSameSeedReplacement`, `isSmallRankedSample` (lines 6–43).
- `src/farmbench/public/ops-runner.ts:137-142` re-exports all six helpers as public API. They are importable by operator tooling, not by an in-season agent.
- The `farmbench leaderboard <season-id>` CLI command exists (`src/farmbench/cli.ts:177`, `src/farmbench/cli/commands/leaderboard.ts#runLeaderboard`).

## What the agent actually sees — probe P-G (seed 1)

`get_observation` through `createRun({seed:'1'})` → `createSession` → `invokeTool` returned `ok=true` with keys:

`yearIndex, day, phase, tick, date, cashCents, opportunities, domains, capacity, allowExternalLabor, crewHired, crewHint, fieldCount, workOrderCount, noticeCount, notices, workOrderIds, cashFlow, pendingInputs, finance, fields, herds, reputation, marketReport, contractor, readiness, workOrders, alerts, deadlines, activity, rumours`

Regex scan of the whole observation for `rank|sample|minimum|leaderboard` → **`null`**. `src/farmbench/engine/observe.ts#buildObservation` contains zero rankability references (2208 lines searched). Of 401 registered tools, none exposes rankability/leaderboard state; the only regex matches are `sample_lot` (inventory sampling) and `get_variety_ranking` (seed catalog), both unrelated. `src/farmbench/tools/input-schema-fallbacks.ts` and `src/farmbench/tools/registry.ts` contain no rankability-related tool names or argument keys.

## What works

The rules are documented and the helpers are published through the public API barrel. An operator with code access can read them.

## What is broken for an AI agent

The agent cannot see any of this during a season. It cannot tell which outcomes will rank, that five attempts are required, whether its current sample is small, or that a leaderboard exists. The design contract in `lat.md/tools.md#Observations` ("compact agent views expose farm truth") does not include benchmark-publication truth. See finding **F5**.

## Fix

Add a read-only `get_rankability_status` tool in `src/farmbench/tools/registry/observe.ts#observeToolEntries` (or extend `buildObservation` with a `rankability` view) that publishes `RANKABLE_OUTCOMES`, `MIN_RANKED_ATTEMPTS`, the current ranked-attempt count per model, `isSmallRankedSample(count)`, and the leaderboard basis. Register a schema entry in `src/farmbench/tools/input-schema-fallbacks.ts` if a generated schema is used. Cite `[[scoring#Rankability and validity gates]]` via a `// @lat:` backlink on the new export.
