# Findings and fixes - rankability and minimum sample

All findings are **source-verified** static traces with live-caller chains. No runtime probe was run.

Summary: 0 Critical, 1 High, 4 Medium, 3 Low.

## High

### RK-01 - A sub-five leaderboard is persisted before any size check

- **Where:** `src/farmbench/runner/results.ts#exportLeaderboard` (`:1339-1355`: filters rankable, then `buildLeaderboard(records)` at `:1352` and `writeLeaderboard` at `:1353`, with no `publication` option) <- `src/farmbench/cli/commands/leaderboard.ts:73-77` (calls `exportLeaderboard`, then `warnSmallBoard`, then returns 2). Both are public (`src/farmbench/public/ops-runner.ts:159-163`).
- **Why:** `buildLeaderboard` enforces `MIN_RANKED_ATTEMPTS = 5` only when `publication: true` (`results.ts:1136-1143`); otherwise it annotates `smallSample` (`:1192-1196`). So `farmbench leaderboard` on a no-manifest season writes `leaderboard.json` for a small sample and *then* exits 2, and any program calling `exportLeaderboard` persists a weak board silently.
- **Fix:** in `exportLeaderboard` pass `{ publication: true }` (or check the size before writing), and in `runLeaderboard` build the board, check it, then write. Make `publication` the default in `buildLeaderboard`.
- **Positive regression scenario:** a two-run season leaves no `leaderboard.json` and exits 2.
- **Negative regression scenario:** a five-run season writes the board and exits 0.

## Medium

### RK-02 - V10 trusts a supplied board's `runCount` instead of recomputing rankable rows

- **Where:** `src/farmbench/validity/publish-gate.ts#readRankedAttemptCount` (`:171-187`) -> `src/farmbench/validity/gates.ts#evaluateRankedSample` (`:570-581`) <- `evaluatePublicationGate` (`:61-62,149-161`).
- **Why:** the count is read from `entry.runCount`, which an audit board built with `includeExcluded: true` inflates with non-rankable attempts (`src/farmbench/runner/results.ts:1114-1130,1192`). A hand-written board with `runCount: 5` also passes. The gate never looks at the per-run outcomes it already receives.
- **Fix:** count only rows whose `runs[]` are rankable (`isRankable` on each run outcome), or require the board to be a publication board.
- **Positive regression scenario:** a board with 1 rankable and 4 excluded runs fails V10.
- **Negative regression scenario:** a board with 5 rankable runs passes.

### RK-03 - Harness-failure replacement has no live caller, but season close requires it

- **Where:** `src/farmbench/season/manager.ts#replaceHarnessFailedAttempt` (`:272-334`) is referenced only by `src/farmbench/public/ops-season.ts:47` and `tests/unit/season/manager.test.ts:102-138`; `closeSeason` (`:380-430`) rejects a missing/different-seed/declared replacement.
- **Why:** a season with a `harness_error` attempt cannot close through any command, and the replacement helper only declares an attempt (status `'declared'`) that nothing executes.
- **Fix:** add a season CLI replacement command (or automatic retry) that declares and runs the same-seed replacement.
- **Positive regression scenario:** a harness-failed attempt is replaced and the season closes.
- **Negative regression scenario:** a different-seed replacement is still rejected.

### RK-04 - V10 is conditional and absent from the mandatory gate set

- **Where:** `src/farmbench/validity/gates.ts` (`:534-536` appends V10 only when supplied; `MANDATORY_GATE_IDS` `:287-298` excludes it).
- **Why:** the `scripts/validity-gates.ts` path can omit V10 entirely, so a small ranked sample is not blocked there. The CLI path injects V10 (`publish-gate.ts:149-161`), so the behavior differs by entry point.
- **Fix:** add V10 to the mandatory set (or always inject it in the scripts path).
- **Positive regression scenario:** evidence without a board count fails.
- **Negative regression scenario:** a five-run board passes.

### RK-05 - `RANKABLE_OUTCOMES` is a mutable exported Set

- **Where:** `src/farmbench/runner/rankability.ts:12`, exported through `src/farmbench/public/ops-runner.ts:144-150`.
- **Why:** any importer can call `.add('provider_failure')`, changing rankability for every consumer (`shouldExcludeFromRanking`, `:83-84`) at runtime. A mutable allowlist is not a guarantee.
- **Fix:** keep the set private and export a frozen `ReadonlySet` or a `isRankableOutcome()` predicate.
- **Positive regression scenario:** a mutation attempt is a type error / no-op.
- **Negative regression scenario:** `completed` and `bankrupt` still rank.

## Low

### RK-06 - `joinBoardViews` has no live caller

- **Where:** `src/farmbench/season/reports.ts#joinBoardViews` (`:184-201`); only `tests/unit/season/board-source.test.ts` calls it.
- **Why:** the official/neighbour separation is enforced by a helper no runtime route uses (`tagBoardRows` is used at `reports.ts:354-355`).
- **Fix:** wire it into the leaderboard/dashboard route, or delete it.

### RK-07 - An undefined outcome is treated as rankable

- **Where:** `src/farmbench/runner/rankability.ts#shouldExcludeFromRanking` (`:83-84`).
- **Why:** `outcome !== undefined && !RANKABLE_OUTCOMES.has(outcome)` means a bare record with no outcome, no failure class and no exclusion flag ranks. Validated run results always carry an outcome, but the public helper accepts the loose shape.
- **Fix:** exclude when the outcome is undefined.

### RK-08 - The dashboard displays small-sample boards without blocking

- **Where:** `src/_elysia/app/src/sessions/leaderboard.ts:123` (`smallSample: runs.length < MIN_RANKED_ATTEMPTS`).
- **Why:** the annotation is shown but the row is still presented as a ranking; an agent reading the dashboard can mistake it for a publishable result.
- **Fix:** hide or explicitly label small-sample entries as non-publishable in the dashboard payload.
