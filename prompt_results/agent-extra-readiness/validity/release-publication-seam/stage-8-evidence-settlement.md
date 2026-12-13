# Stage 8 - Evidence and settlement

Question: does a fixed-seed 365-day year produce observable evidence that publication is gated by V1-V9 and sufficient dominance, or is the seam cosmetic?

## What a seed-1 year yields

`runSeasonCli` orchestrates the season, builds the report and writes it with `release = undefined` (`src/farmbench/season/cli.ts:250-317`). The written artifact contains the leaderboard, totals, NAV audits, catalog provenance and - only if supplied - validity (`src/farmbench/season/reports.ts:361-372`, `:618-629`). No V1-V9 status appears in it. The agent can separately run `season evidence` and see archive/exploit/dominance pass/fail (`season/cli.ts:453-469`), but that output is not persisted anywhere and does not gate the report.

## Assessment

For this lens the seam is **cosmetic at the season-report boundary**: the evidence exists and is computed (and the dominance default is the correct 4), but it is not attached to the report, and the report write does not require it. Publication gating is real only on the separate `publish --evidence` path, where V7 is also unverified (stage 7). A full 365-day seed-1 run would therefore demonstrate a written report, not a gated one.

## Fix

Persist the collected evidence with the report, require a publishable `validityReleaseReport` on write, and verify V7 by recomputation. Then a fixed-seed year's artifact would carry observable gate evidence rather than a disconnected pass/fail line.

Runtime: not re-probed; no 365-day season was executed.
