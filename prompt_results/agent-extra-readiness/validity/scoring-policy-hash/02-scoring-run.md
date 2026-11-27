# Stage 2 — Scoring run

From a fixed `--seed 1` season, are NAV and outcomes produced by the authoritative scoring function?

**What works [S/R].** `src/farmbench/engine/scoring.ts#scoreFarmRun:968` scores opening against terminal and always returns both bases (`:1018` uses `navCore(state, FORCED_LIQUIDATION_HAIRCUTS, pricers, openingState)`). `lat.md/scoring.md#NAV and outcomes:11-13` documents this as the single source of truth. The runtime smoke probe (`bun run farmbench smoke --seed 1`) completed 4 phases with hash `e4f7b0d0…`, and the fixed-seed driver probe produced terminal NAV/hash via the same engine module. `createRunResultRecord` (`src/farmbench/runner/results.ts:394-424`) revalidates score arithmetic (`:482-503`: NAV reconciliation, integer profit, token usage) before a card can be sealed.

**What is broken [S].** `scoreFarmRun` does not itself read or stamp `SCORING_POLICY_HASH`; the only production import is `src/farmbench/season/attempt.ts:25,351`, which writes `scoringHash: SCORING_POLICY_HASH` into provenance at attempt settlement. A direct caller of `scoreFarmRun` (for example a lifecycle driver) produces a score with no policy marker, so the identity travels with the *attempt*, not with the scoring function's output. The doc claim that the hash "versions the policy" is true, but the binding is applied one layer up.

**Fix.** Include `scoringHash: SCORING_POLICY_HASH` in the `FarmScoreBreakdown` produced by `scoreFarmRun`, and have attempt settlement assert equality rather than writing it independently.
