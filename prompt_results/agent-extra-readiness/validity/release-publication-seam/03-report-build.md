# Stage 3 — Report build

Trace building the season leaderboard; does it consume settled, rankable results?

**What works [S].** `src/farmbench/season/reports.ts#buildSeasonLeaderboard:109-130` filters manifests through `isRankable` by default (`:120`), throws when no attempt is rankable (`:121-125`), and delegates to `src/farmbench/runner/results.ts#buildLeaderboard:965-1098`, which validates every card, rejects duplicates and computes a single shared median (`:1020-1022`). `buildSeasonReport:133-208` joins rank, costs, tokens, failures and per-attempt NAV audits; `checkSeasonAttemptArchives:223-252` re-verifies archive checksums via `collectArchiveEvidence`. `lat.md/season-workflows#Reports:43-47` documents the filter.

**What is broken [S].** "Settled" is only partially verified: `checkSeasonAttemptArchives` sets `reportMatchesSavedScore` from a caller argument defaulting to `false` (`evidence.ts:187`), so unless an operator supplies it, the archive check fails closed rather than proving settlement. `buildSeasonReport` itself does not call `checkSeasonAttemptArchives` — the two are independent helpers, with `collectSeasonEvidence` (stage 4) being the caller. `allAttemptsLeaderboard` is always built with `includeExcluded:true` (`reports.ts:171-173`), bypassing the rankability guard under a different field name.

**Fix.** Have `buildSeasonReport` run `checkSeasonAttemptArchives` internally with measured `reportMatchesSavedScore`, and mark the excluded board with a distinct schema kind.
