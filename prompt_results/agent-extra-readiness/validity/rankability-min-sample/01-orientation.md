# Stage 1 - Orientation

Does an agent see the rankable outcomes and the minimum ranked sample?

## Documented contract

- `lat.md/scoring.md#Rankability and validity gates`: "Only clean completed
  and bankrupt outcomes rank; everything else is auditable but excluded."
  `MIN_RANKED_ATTEMPTS` guards small-sample publication and
  `isSmallRankedSample` discloses small samples rather than silently dropping
  them.
- `lat.md/validity.md#Publication gates`: V10 is conditional, "emitted only
  when ranking evidence is supplied", and a small ranked sample "cannot
  publish a rank".
- `lat.md/tools.md#Observations` describes a compact observation of farm
  truth. No rankability or season-manifest field is part of it.

## What exists

- The policy is exported to consumers through the ops-runner facet:
  `src/farmbench/runner/rankability.ts#MIN_RANKED_ATTEMPTS`,
  `#RANKABLE_OUTCOMES`, `#isRankable`, `#shouldExcludeFromRanking`,
  `#requiresSameSeedReplacement`, `#isSmallRankedSample`; re-exported by
  `src/farmbench/public/ops-runner.ts`.
- The only agent-facing rankability surface is the `get_season_manifest`
  tool: entry at `src/farmbench/tools/registry/foundation.ts` (order 139,
  description "Return the persisted season attempt manifest bundle...") with
  handler `invokeE2` at `foundation.ts:1044-1060`. Live chain:
  `foundationToolEntries` -> `src/farmbench/tools/registry.ts#TOOL_REGISTRY` ->
  `availableToolsForState` -> `src/farmbench/runner/dispatcher.ts#invokeTool` ->
  `invokeE2`. `foundationToolEntries` stamps `phase: '*'` on every foundation
  entry (`foundation.ts:1315-1323`).
- The handler returns the raw `SeasonManifestBundle`, which includes each
  attempt's `seed` and `baseSeed` (`src/farmbench/season/orchestration.ts#AttemptManifest`).

## What is broken or missing

- **RB-11 (Medium).** No prompt or observation text mentions rankability,
  exclusion or `MIN_RANKED_ATTEMPTS`; a grep of
  `src/farmbench/providers/prompt.ts` and
  `src/farmbench/engine/observe.ts#buildObservation` for rank/leaderboard
  wording finds nothing outside alert ranking. `get_season_manifest` is the
  only readout, it is not mentioned in any briefing, and it returns the raw
  manifest (effective seeds included) with no rankability summary.
- **RB-11 (cont.).** The tool cannot even address a non-default season
  through its advertised schema. `get_season_manifest` has no entry in
  `src/farmbench/tools/input-schema-fallbacks.ts#TOOL_ARG_KEYS_BY_NAME`, and
  `seasonId` is not in `#COMMON_TOOL_ARG_KEYS`, so
  `fallbackArgKeysFor('get_season_manifest')` never contains it.
  `src/farmbench/tools/registry.ts#readToolArgKeys` then reduces the provider
  schema to `action` alone, while the handler still reads `seasonId`.

## What works

The operator side is well specified: the rankability policy is a single
module, exported, and documented with its caller surfaces. The foundation
tool exists, is provider-visible (not a placeholder) and returns a valid
manifest when one is committed.

## Fix

1. In `input-schema-fallbacks.ts#TOOL_ARG_KEYS_BY_NAME` add
   `get_season_manifest: ['seasonId']` (or give the tool a hand-written
   `inputSchema`).
2. In `foundation.ts#invokeE2` project the bundle through
   `runner/results.ts#stripPrivateArtifactFields`-style redaction so `seed`
   and non-committed effective seeds never reach the agent, and add a
   `rankability` summary (`rankable`, `excluded`, `minRankedAttempts`).
3. Mention the readout in the day briefing or in the `get_observation`
   documentation slice so the agent can discover the rule it is judged by.
