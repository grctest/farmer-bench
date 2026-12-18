# Stage 8 — Evidence and settlement: does a fixed-seed year show the freeze holding identically?

Status: **BROKEN on the terminal outcome; the tick-boundary freeze itself holds**

## Probe substitute (runner-brief constraint)

The runner brief for this audit forbids running tests, benchmarks or long season simulations and limits compute to
static evidence. The prompt allows either a fixed-seed `--seed 1` probe **or** a file/symbol-level live-caller chain.
This document uses the second form: it traces the exact `farmbench season --seed 1 --days 365` path symbol by symbol and
states what a probe would have to assert. No provider was called.

## The traced season path

1. **CLI** `farmbench season --seed 1 --days 365 ...` (`src/farmbench/season/cli.ts:114` help, `:700-727` seed/days parsing) → `orchestrateSeason` (`src/farmbench/season/orchestration.ts`).
2. **Attempt** `executeAttempt` → `executeAttemptInner` (`src/farmbench/season/attempt.ts:455`) creates the run, session and provider day options.
3. **Day loop** `runProviderDay` (`src/farmbench/providers/session.ts`) runs morning/afternoon/evening/night rounds.
4. **Night settlement** `end_phase` → `advanceInteractivePhase` → `endPhase` (`src/farmbench/engine/facade.ts:297`) → `runTick` (`src/farmbench/engine/tick.ts:83`) → finance system (`src/farmbench/engine/finance-system.ts:130-195`).
5. **Bankruptcy trigger** `serviceDueTermLoans` (`src/farmbench/engine/finance.ts:641-700`) or `covenantsNight` (`lending-night.ts:148-194`) sets the fields that `bankruptcyReason` (`scoring.ts:1786-1806`) reads.
6. **Freeze** the next `endPhase` returns the run unchanged (`facade.ts:336-338`); `advanceSleepDays` stops on bankruptcy (`phase-advance.ts:287-319`); `runDispatcherNoopYears` and the scripted loops break (`dispatcher-scripted.ts:88-98`, `scripted.ts:561`).
7. **Terminal mark** `scoreFarmRun(opening, terminal, farmOutcome)` (`scoring.ts:1291`) → forced basis; `snapshot` (`facade.ts:396-402`) and `buildObservation` (`observe.ts:4400`) agree; `navBasis: 'forced'` in the manifest (`attempt.ts:634-639`).

## What a `--seed 1` probe would observe (static prediction)

| Step | Prediction | Basis |
|---|---|---|
| After the bankruptcy Night | tool list loses mutations, keeps `get_*` and `reflect` | `dispatcher.ts:1718-1726`, `invoke-guards.ts:17-24` |
| Next `end_phase`/`end_day` | `BANKRUPT` (or `PHASE_NOT_ALLOWED`/`ROUND_BUDGET_EXHAUSTED` first, BT-05) | `dispatcher.ts:1095,1178,1242,1285` |
| Clock | does not advance; `endPhase` returns the same run object | `facade.ts:336-338` |
| Day outcome | `round_budget`, not `bankrupt` | `providers/session.ts:757,1353` never fire; `1368-1371` |
| Manifest | `outcome: 'bankrupt'`, `failureClass: 'round_budget'`, `navBasis: 'forced'`, `excludedFromRanking: true` | `attempt.ts:117-135,162-170,631-659` |
| Managed result | validator throws, attempt becomes `harness_error` | `results.ts:499-507`, `run-manager.ts:250-330`, `attempt.ts:794-826`, `orchestration.ts:434-457` |
| Unmanaged report | `buildSeasonReport` throws in `manifestsToResultRecords` | `reports.ts:207-231,353-355,372-374` |
| Snapshot / scoring NAV | forced basis, consistent | `facade.ts:396-402`, `scoring.ts:1291-1367` |
| Within the declaring Night | settlement continues after `defaultedLoanId` is set | BT-03, `finance-system.ts:182-192`, `finance.ts:682-698` |
| Terminal settlement | computed but never applied | BT-04, `attempt.ts:197-229,636-654` |

## Conclusion

The freeze is **identical across snapshots and scoring** and is **enforced at the dispatcher** for tool calls. It is
**not identical end to end**:

- the attempt's terminal classification disagrees with its score (`round_budget` vs `bankrupt`) because the day loop
  detects bankruptcy by an empty tool list that the terminal-safe list prevents (BT-01);
- the resulting manifest cannot be converted to a result record (BT-02);
- settlement continues within the declaring Night after the bankruptcy reason becomes true (BT-03);
- the terminal settlement is advisory only (BT-04).

The fixed-seed evidence the prompt asks for would therefore not show a clean bankrupt year today: it would show a
bankrupt score inside a round-budget/harness-error attempt. The cheapest probe once compute is available:
`farmbench season --seed 1 --days 365 --runs 1 --provider <scripted>` with a scripted policy that stops spending, then
assert `manifest.outcome === 'bankrupt'`, `manifest.failureClass === null`,
`manifest.excludedFromRanking === false`, and that the persisted terminal snapshot re-derives `navBasis: 'forced'`.
