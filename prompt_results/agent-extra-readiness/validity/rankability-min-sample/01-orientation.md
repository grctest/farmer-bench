# 01 Orientation

## Scope

Read the rankability doc; does an AI agent see the rankable outcomes and the
minimum ranked sample before it acts?

## What the docs promise

- `lat.md/scoring.md#Rankability and validity gates` — "Only clean completed and
  bankrupt outcomes rank; everything else is auditable but excluded."
  `MIN_RANKED_ATTEMPTS` is 5 and `isSmallRankedSample` discloses small samples
  rather than silently dropping them.
- `README.md` — "Models are ranked by their median attempt across shared seeds,
  keyed by provider and model; a board needs at least five ranked attempts
  before it is publishable."

## What is exposed on the public surface

- `src/farmbench/runner/rankability.ts#MIN_RANKED_ATTEMPTS` (5) and
  `src/farmbench/runner/rankability.ts#RANKABLE_OUTCOMES`
  (`completed`, `bankrupt`).
- The only agent-callable ranking readout is the `get_season_manifest` tool
  (`src/farmbench/tools/registry/foundation.ts:139,1126-1156`), which returns
  `rankability: { rankable, excluded, minRankedAttempts }` beside a redacted
  manifest. `seasonId` is accepted through the schema-fallback surface
  (`src/farmbench/tools/input-schema-fallbacks.ts#fallbackArgKeysFor`).

## Runtime probe (`--seed 1`)

`probes/probe-rankability-surface.seed1.out`:

- `get_observation` returns `OK`, but the observation payload contains no
  mention of rankability, small-sample minimum, or leaderboards
  (`observationMentionsRankability: false`).
- `get_season_manifest` returns `NOT_FOUND` when no season bundle exists, and
  `OK` with `rankability: { rankable: 2, excluded: 2, minRankedAttempts: 5 }`
  for a four-attempt bundle (two `completed`/`bankrupt`, one
  `agent_failure`+`harness_error`, one `interrupted`).
- The provider prompt layer (`src/farmbench/providers/*`) never mentions
  rankability or the sample minimum.

## What works

- The minimum sample (5) and the exclusion counts are visible to an agent that
  knows to call `get_season_manifest` after a season is persisted.
- Rankable outcomes are correctly defined and exported by the runner module.

## What is broken or missing for an agent

- During a live 365-day run the agent cannot see the rankability rules at all:
  the observation has no rankability field and no alert points at the manifest
  readout.
- `get_season_manifest` exposes the minimum sample but not the allowlist of
  rankable outcomes, so the agent cannot learn from the tool surface which
  terminal outcomes rank.
- The tool description does not say the readout exists; an agent must discover
  it by name.

## Fixes

1. Add `rankableOutcomes: ['completed', 'bankrupt']` to the `rankability`
   object in `src/farmbench/tools/registry/foundation.ts` (`invokeE2`,
   `get_season_manifest` branch) so the tool readout matches the policy.
2. Mention the readout in the `get_season_manifest` description ("includes
   rankability counts and the ranked-sample minimum").
3. If the benchmark wants the agent to know the rule before acting, surface the
   minimum sample in `buildObservation` (`src/farmbench/engine/observe.ts`)
   under a compact `ranking` block (static policy values only — no hidden
   state).

## Evidence classes

`docs-verified`, `source-verified`, `runtime-probed`.

