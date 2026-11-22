# Audit index — the rankability-min-sample farmer

**Lens (one narrow systems slice):** only rankable outcomes enter leaderboards, and small samples cannot be published as strong results.

**Persona:** an AI agent running full 365-day seasons through the public dispatcher/tool surface with fixed seed `1`, aiming to turn a profit, then attempting to publish a strong claim from fewer than five ranked runs and injecting a harness-failed attempt.

**Verdict:** the exclusion machinery is live and real (non-rankable outcomes are removed from ranked boards, not merely flagged). The minimum-sample rule is **not** a gate: below `MIN_RANKED_ATTEMPTS = 5` the only effect is an advisory `smallSample` annotation. A 1-run board is built, written, printed by the CLI with `rank: 1`, and `validityReleaseReport` returns `publishable: true` with 9/9 gates passing. Harness-failure replacement is a published helper with no production caller.

## Documents (one per section-3 stage)

1. [01-orientation.md](01-orientation.md) — can the agent see rankable outcomes and the minimum sample?
2. [02-outcome-classification.md](02-outcome-classification.md) — are outcomes classified via exposed helpers?
3. [03-exclusion-check.md](03-exclusion-check.md) — are excluded outcomes actually removed?
4. [04-failed-attempt-handling.md](04-failed-attempt-handling.md) — harness-failed attempt replacement.
5. [05-leaderboard-build.md](05-leaderboard-build.md) — does the board consume only rankable outcomes?
6. [06-small-sample-probe.md](06-small-sample-probe.md) — publish with <5 ranked runs.
7. [07-strong-claim-check.md](07-strong-claim-check.md) — present a small sample as a strong result.
8. [08-evidence-and-settlement.md](08-evidence-and-settlement.md) — fixed-seed 365-day evidence and settlement.
9. [findings-and-fixes.md](findings-and-fixes.md) — severity-ranked findings with exact file/symbol fixes.

## Design docs read (section 1)

All non-test `lat.md/*.md` docs plus root `README.md`. Load-bearing contracts:
- `lat.md/scoring.md#Rankability and validity gates` — clean completed and bankrupt outcomes rank; others are auditable but excluded; `isRankable`, `MIN_RANKED_ATTEMPTS`, `RANKABLE_OUTCOMES`, `shouldExcludeFromRanking`, `requiresSameSeedReplacement`, V1–V9 gates.
- `lat.md/validity.md#Publication gates` and `lat.md/validity-evidence.md` — V1–V9 evidence-driven publication.
- `lat.md/season-workflows.md#Reports` and `#Cost and closure reporting` — leaderboards rank rankable manifests; `replaceHarnessFailedAttempt` controls harness-failure replacement.
- `lat.md/runner-internals.md#Results and provenance`, `lat.md/cli-commands.md#Leaderboard and reports`, `lat.md/tools.md#Observations`, `lat.md/glossary.md` — published views and the agent's visible state.
- `lat.md/agent-readiness.md` and `lat.md/testing-readiness.md` — audit conventions and previously recorded advisory-only seams.

## Probe method and provenance

Probes were executed with `bun` through the public tool surface: `createRun` → `createSession` → `invokeTool`, `runScriptedFarmYear` (public dispatcher driver), `buildSeasonLeaderboard` / `buildLeaderboard` / `exportLeaderboard`, `validityReleaseReport`, and the `farmbench leaderboard` CLI. The `/workspace` mount was intermittently unreadable (EIO) during the run; probes were therefore executed against byte-identical copies of the repo source. Verified SHA-256 prefixes (identical across `/workspace/farmer-bench` and the probe copy):

| file | sha256 (first 8) |
|---|---|
| `src/farmbench/runner/rankability.ts` | `fe527e25` |
| `src/farmbench/runner/results.ts` | `af1229f3` |
| `src/farmbench/validity/gates.ts` | `2555e28b` |
| `src/farmbench/season/manager.ts` | `5ca62f8c` |

No probe result in this folder is fabricated; each finding cites either a live-caller chain with `file:line` or a probe ID below.

- **P-A** (helper classification): `isRankable`/`shouldExcludeFromRanking`/`requiresSameSeedReplacement` on every outcome string plus a missing outcome.
- **P-B** (five fixed-seed seasons): `runScriptedFarmYear('1')` and replicates `1:replicate:2..5`, 1460 ticks each.
- **P-C** (exclusion): mixed rankable/failed manifest boards, audit board, direct `buildLeaderboard`, all-excluded board.
- **P-D** (small sample): boards with 1–5 ranked runs.
- **P-E** (strong claim): `validityReleaseReport` with one ranked outcome and otherwise passing evidence.
- **P-F** (harness replacement): plan → start → fail → archive → replace → close, plus fallback manifest.
- **P-G** (orientation): `get_observation` keys and tool registry scan in a seed-1 session.
- **P-H** (publication): `exportLeaderboard` and `farmbench leaderboard S-small` with exactly one ranked run.

## Top findings

| severity | finding |
|---|---|
| Critical | F1 — `MIN_RANKED_ATTEMPTS` is annotation-only; 1-run boards publish as rank 1, 9/9 gates pass. |
| High | F2 — `replaceHarnessFailedAttempt` has no live production caller; harness failures cannot be swapped into ranking through the running season. |
| High | F3 — `shouldExcludeFromRanking` defaults a missing outcome to rankable; declared (unexecuted) replacements classify as rankable. |
