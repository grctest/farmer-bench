# Stage 7 — Outcome

**Question:** check `scoreFarmRun` and `RANKABLE_OUTCOMES`; is the agent's season actually ranked
on realized value?

**Status: NOT READY.** Both rankable outcomes are admitted by the policy (`completed` is
demonstrated in the committed reference artifact; `bankrupt` has no committed attempt), but the
season is not ranked on realized value, and the ranking surfaces disagree about which NAV basis
they rank.

## What the design says

- `lat.md/scoring.md` (Rankability and validity gates): only clean `completed` and `bankrupt`
  outcomes rank; `isRankable` is the canonical predicate shared by cards, manifests and gates;
  `MIN_RANKED_ATTEMPTS` is 5; least-loss ranking orders rankable attempts by terminal NAV.
- `lat.md/scoring.md` (NAV and outcomes): terminal basis is holding only for a completed outcome;
  bankruptcy forces the liquidation basis.
- `lat.md/season-workflows.md` (Reports): the leaderboard defaults to the forced basis so completed
  and bankrupt outcomes share a mark.

## What the code does

- `src/farmbench/engine/scoring.ts#scoreFarmRun` resolves `bankrupt = bankruptcyReason(terminal) !== null`,
  overrides a caller `completed` to `bankrupt`, and selects `terminal = holding` only when
  `resolvedOutcome === 'completed'`, else `terminal = forced`. `profitCents = terminal.total −
  opening.total`; opening is always holding.
- `src/farmbench/runner/rankability.ts#RANKABLE_OUTCOMES` = `{completed, bankrupt}`;
  `#shouldExcludeFromRanking` also excludes an explicit flag, any failure class, and delegated-review
  telemetry with reviewed-bad/unreviewed work; `#isRankable` negates it.
- `season/attempt.ts#executeAttemptInner` writes `navCents = score.terminal.total` with
  `navBasis = score.outcome === 'completed' ? 'holding' : 'forced'`.
- Consumers select different bases:
  - `season/reports.ts#buildSeasonLeaderboard` → `results.ts#buildLeaderboard` with
    `basis: options.basis ?? 'forced'`;
  - `season/orchestration.ts#medianNavByModel` reads `manifest.score.terminalBases?.forced.total`;
  - `runner/results.ts#exportLeaderboard` calls `buildLeaderboard(records)` with no basis, so
    `rankedTerminalNav` falls through to `record.score.terminal.total` (mixed);
  - `season/pilot.ts#pilotAttemptsFromManifests` uses `manifest.navCents` (mixed);
  - `runner/rankability.ts#leastLossRanking` uses `attempt.navCents` (mixed) against
    `openingNavCents` (holding).

## What works

- `bankrupt` and `completed` are both admitted by `RANKABLE_OUTCOMES`; failure classes are excluded;
  `MIN_RANKED_ATTEMPTS` guards small boards; per-model keys include provider and model.
- Bankruptcy overrides a caller-supplied `completed`, so a failed state cannot be ranked holding.
- The season leaderboard can rank either basis and refuses a record that lacks the requested one
  (`results.ts#rankedTerminalNav`).
- `leastLossSummary` is derived only from rankable manifests and is attached as an optional report
  field.

## What is broken or missing for an AI agent

1. **Completed attempts rank on book NAV, not realized value** (`F2`). A completed run's manifest
   `navCents` is the holding mark; the forced haircuts never apply to it. Only failures (and the
   forced-basis leaderboard) see the liquidation mark.
2. **Ranking consumers disagree.** Two surfaces rank forced (`buildSeasonLeaderboard`,
   `medianNavByModel`), three rank mixed (`exportLeaderboard`, `pilotAttemptsFromManifests`,
   `leastLossRanking`). The same attempt can have a different rank depending on which report is read;
   `buildSeasonReport` even carries both at once (`leaderboard` forced, `leastLoss` mixed).
3. **`leastLossRanking` mixes a holding opening with a basis-dependent terminal.** For a bankrupt
   attempt, `lossCents = openingHolding − forcedTerminal`; for a completed one it is
   `openingHolding − holdingTerminal`. The two losses are not comparable.
4. **A bankrupt attempt can outrank a completed one on a mark its owner would never receive.**
   `bankrupt` is rankable and its forced NAV can be positive, while the actual terminal payout
   (`terminalSettlementPayout`) is separately computed and never used for ranking (`F1`).
5. **V2 “completion handling” cannot pass a real bankrupt attempt.** `validity/gates.ts#evaluateOutcomes`
   requires `outcome.forcedLiquidation === true` for a bankrupt outcome, but no producer anywhere in
   `src/` or `scripts/` sets that field (grep: only the type declaration and the check). The evidence
   section is caller-built, so the gate fails closed on a real bankrupt manifest.
6. **The only committed 365-day attempts are all `completed`** (`docs/reference/scripted-year-baseline.json`),
   so the bankrupt branch has no committed end-to-end evidence.

## How to fix

- Pick one basis for ranking (forced is the documented default) and make `navCents` carry it for
  every attempt; or carry `navCentsByBasis` and require consumers to select.
- Fix `leastLossRanking`, `pilotAttemptsFromManifests` and `exportLeaderboard` to read
  `terminalBases.forced` (and a forced opening where the loss is defined).
- If bankrupt attempts rank, rank them on `terminalSettlement.payoutCents` (or explain why the
  forced mark is the intended number).
- Derive `forcedLiquidation` from `manifest.navBasis === 'forced'` (or the presence of
  `score.terminalBases`) in the V2 evidence collector.
- Add a committed bankrupt attempt to the reference set.

## Evidence

- source-verified: `scoring.ts#scoreFarmRun`, `#bankruptcyReason`; `rankability.ts#RANKABLE_OUTCOMES`, `#shouldExcludeFromRanking`, `#isRankable`, `#leastLossRanking`; `season/attempt.ts#executeAttemptInner`; `season/reports.ts#buildSeasonLeaderboard`; `season/orchestration.ts#medianNavByModel`; `runner/results.ts#exportLeaderboard`, `#buildLeaderboard`, `#rankedTerminalNav`; `season/pilot.ts#pilotAttemptsFromManifests`; `validity/gates.ts#evaluateOutcomes`, `#OutcomeHandlingEvidence`.
- committed-artifact: `docs/reference/scripted-year-baseline.json` attempts (all completed, all unprofitable).
