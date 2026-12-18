# Stage 2 - Scoring run

From a fixed-seed season, are NAV and outcomes produced by the authoritative
scoring function, and does that function consume the policy identity?

## Live chain

`src/farmbench/season/attempt.ts#executeAttemptInner` (455-769) runs the
provider-day loop, then at line 632 calls:

```ts
const score = scoreFarmRun(openingState, session.run.state, farmOutcome);
```

`scoreFarmRun` (`src/farmbench/engine/scoring.ts` 1291-1367):

- resolves bankruptcy authoritatively (`bankruptcyReason(terminalState) !== null`
  overrides a caller-supplied `completed`, 1297-1300);
- folds `computeNav` (holding, `RAW_HAIRCUTS`) and
  `forcedLiquidationBreakdown` (`FORCED_LIQUIDATION_HAIRCUTS`) at both opening
  and terminal states (1305-1316);
- selects the terminal basis by `resolvedOutcome === 'completed'`
  (1321-1322, 1344-1347);
- returns `openingBases` and `terminalBases` (1356-1363) plus stewardship
  signals.

Other live callers confirm it is the single scorer: `src/farmbench/persistence/run-store.ts#scoreRunAtStop`
(451), `src/farmbench/runner/scripted.ts` (425, 972),
`src/farmbench/runner/lifecycle-drivers.ts` (1616, 1718),
`src/farmbench/runner/personas.ts` (794), `src/farmbench/engine/state/nav.ts#assessNavAcrossStates`
(59), `src/farmbench/validity/nightly-harness.ts` (201), and the performance
suite.

## What works

- One function owns both bases and the bankruptcy override; the attempt manifest
  records `navCents = score.terminal.total` with an explicit `navBasis`
  (`attempt.ts` 634-653).
- `src/farmbench/engine/state/nav.ts#navFor` and `#assessNavAcrossStates`
  expose the same breakdown to tools and snapshots.
- `get_nav_breakdown` calls `computeDetailedNav` and
  `forcedLiquidationBreakdown` directly (`observability.ts` 1472-1473) and
  publishes both reconciled sections.

## What is broken or missing

- **SP-04 (Medium)**: `scoreFarmRun` never reads `SCORING_POLICY_HASH`,
  `SCORING_POLICY_VERSION` or the `outcomeBasis` entry inside the hash. The
  basis rule is a literal, duplicated in at least six places:
  `attempt.ts` 635, `src/farmbench/runner/results.ts` 1261 and 1394,
  `src/farmbench/engine/state/nav.ts` 63, `src/farmbench/engine/facade.ts#navSnapshot`
  (`navBasis` forced when bankrupt, ~line 401), and
  `src/farmbench/persistence/run-store.ts` 467. A change at one site leaves the
  others and the policy record stale.
- **SP-12 (Medium)**: the score persisted by `run-store.ts#scoreRunAtStop`
  (451-464) goes into `run_score(run_id, outcome, score_json, created_at)`
  (`migrations.ts` 82) with no scoring hash or version. `run-manager.ts#reconcileManagedRunResult`
  (268-292) rebuilds a v1 card with no provenance from it.
- The 365-day horizon is not enforced inside `scoreFarmRun`; it is a season
  orchestration parameter (`src/farmbench/season/manager.ts#SEASON_HORIZON_DAYS`),
  so a scoring run is only 365 days if its caller asks for 365 days.

## Fixes

1. Export a frozen `SCORING_POLICY` object from `scoring.ts` containing the
   version, outcome-basis rule and haircut tables, and have `scoreFarmRun`
   select the basis from it. Add a single `basisForOutcome(outcome)` helper and
   replace the six literals.
2. Add `scoring_hash`/`scoring_version` to `run_score` in a new migration, write
   them in `scoreRunAtStop`, and refuse to reconcile a stored score whose hash
   differs from the live one.
3. In `executeAttemptInner`, assert `days === SEASON_HORIZON_DAYS` (or record the
   horizon in the score card) so a scored season is provably one crop year.
