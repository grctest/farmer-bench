# Stage 1 — Orientation

The agent must see which outcomes are rankable and what the minimum ranked sample is before it runs a season.

**What works [S].** `src/farmbench/runner/rankability.ts` publishes the whole policy as named constants: `MIN_RANKED_ATTEMPTS = 5` (`:6`), `RANKABLE_OUTCOMES = new Set(['completed','bankrupt'])` (`:9`), `VERIFICATION_EXCLUSION_REASON = 'UNVERIFIED_DELEGATED_WORK'` (`:28`), plus predicates `isRankable`, `shouldExcludeFromRanking`, `requiresSameSeedReplacement`, `isSmallRankedSample`. `lat.md/scoring.md#Rankability and validity gates:45-49` documents the same contract: only clean completed/bankrupt outcomes rank; `MIN_RANKED_ATTEMPTS` is 5.

**What is broken [S].** The agent cannot see any of this through its playing surface. `src/farmbench/engine/observe.ts#buildObservation` has no rankability or gate field (grep: zero hits), and `src/farmbench/tools/input-schema-fallbacks.ts#fallbackArgKeysFor` has no rankability keys. The constants are re-exported through `src/farmbench/public/ops-runner.ts:137-142`, which is a generated API surface for external tooling, not an in-season tool. `lat.md/scoring.md:49` says `isSmallRankedSample` "discloses small samples rather than silently dropping them" — the disclosure exists on leaderboard entries (stage 6), but an agent orienting from observation alone cannot discover it.

**Fix.** Add a `ranking` field to `buildObservation` (eligible outcomes, minimum sample, current ranked count, last gate decision) and a `get_rankability_policy` read tool.
