# Stage 7 — Consistency probe: do snapshot, dispatcher and scoring agree?

Status: **PARTIAL / BROKEN on classification**

## Agreement matrix for one bankrupt terminal state

| Surface | Symbol | Terminal value | Basis / outcome | Agrees? |
|---|---|---|---|---|
| Scoring | `scoreFarmRun` (`src/farmbench/engine/scoring.ts:1291-1367`) | forced NAV | `outcome: 'bankrupt'` | yes |
| Snapshot | `snapshot` (`src/farmbench/engine/facade.ts:431-439`) | forced NAV | `navBasis: 'forced'` | yes |
| Observation | `buildObservation` (`src/farmbench/engine/observe.ts:4391-4401`) | forced NAV | no basis label | value yes, label no (BT-07) |
| Dispatcher guard | `invokeToolCore` + `isTerminatedCallBlocked` (`src/farmbench/runner/dispatcher.ts:1285`, `invoke-guards.ts:17-24`) | mutation blocked | `BANKRUPT` when reached | yes for the block, precedence differs (BT-05) |
| Dispatcher tool list | `availableTools` (`dispatcher.ts:1718-1746`) | reads + reflect only | terminal-safe list | yes |
| Attempt manifest | `executeAttemptInner` (`src/farmbench/season/attempt.ts:631-659`) | forced NAV | `outcome: 'bankrupt'`, `navBasis: 'forced'` | yes |
| Attempt failure class | `seasonFailureClass` (`attempt.ts:117-135`) | n/a | `round_budget` | **no** (BT-01) |
| Rankability | `shouldExcludeFromRanking` (`src/farmbench/runner/rankability.ts:71-85`) | n/a | excluded because a failure class is present | **no** vs `lat.md/scoring.md:55` ("Only clean completed and bankrupt outcomes rank") |
| Result-record validator | `validateRunResultRecord` (`src/farmbench/runner/results.ts:491-507`) | n/a | rejects `bankrupt` + failure class | **no** (BT-02) |
| Terminal view | `get_insolvency_status` (`src/farmbench/tools/registry/finance.ts:1775-1820`) | holding NAV | `advisoryOnly: true`, reason present | **no on basis** (BT-06) |
| Lender view | `get_lender_status` (`finance.ts:1500-1773`) | holding NAV | no reason, `enforcementActive` only | **no on basis** (BT-06) |

The three core surfaces named by the prompt (snapshot, dispatcher, scoring) agree that the terminal state *is bankrupt*
and that the mark is forced. The disagreement is one level up: what the attempt is *classified as* and whether the
result can be turned into a score card.

## BT-01 (Critical) — a bankrupt provider attempt cannot end as `bankrupt`

`runProviderDay` (`src/farmbench/providers/session.ts`) returns `result('bankrupt', null)` only when
`availableTools(session).length === 0` (lines 757-759 and 1353-1355). In the bankrupt state `availableTools`
(`dispatcher.ts:1718-1726`) keeps every read-only tool and `reflect`, and `get_observation` is registered phase `'*'`
(`src/farmbench/tools/registry/observe.ts:312-320`), so the list is never empty.

Chain after a mid-season bankruptcy:

1. The Night tick that records bankruptcy advances the clock to the next morning (`src/farmbench/engine/tick.ts:98-104`; the finance system is last, `systems.ts:204-218`), so that day returns `completed` (`providers/session.ts:1361-1363`).
2. Next day: `endPhase` freezes (`facade.ts:336-338`), so `end_phase`/`end_day` cannot advance the clock; the backstop at `providers/session.ts:1364-1367` fails and the day returns `round_budget` (1368-1371).
3. `DAY_OUTCOME_TO_FARM_OUTCOME['round_budget'] = 'interrupted'` (`attempt.ts:162-170`); `scoreFarmRun` still reports `bankrupt` (`scoring.ts:1299-1300`); `navBasis` is forced (`attempt.ts:634-639`); `seasonFailureClass` preserves `round_budget` (`attempt.ts:117-135`).

Result: `manifest.outcome === 'bankrupt'` but `manifest.failureClass === 'round_budget'` and
`excludedFromRanking === true`. A bankruptcy on the final horizon day is the only case that stays clean (the day loop
exits by horizon, not by failure). The stale assertion `availableTools(session) == []` in
`tests/unit/runner/tool-dispatcher-continued.test.ts:69` is the only place that encodes the old assumption (BT-10).

**Fix:** stop the attempt on bankruptcy explicitly, e.g. in `runProviderDay` check
`bankruptcyReason(session.run.state) !== null` at the top of the phase loop and return `result('bankrupt', null)`, instead
of inferring bankruptcy from an empty tool list. Keep the empty-list check as a separate condition.

## BT-02 (High) — `bankrupt` plus a failure class is rejected by the result-record validator

`validateRunResultRecord` (`src/farmbench/runner/results.ts:491-507`) throws:

> Invalid run result record: a ranked outcome cannot carry a failure class

when `score.outcome` is `completed`/`bankrupt` and `failureClass !== undefined`.

Chain in the managed path:

1. `executeAttemptInner` calls `failManagedRun(..., 'interrupted', ...)` for the `round_budget` bankruptcy (`attempt.ts:744-754`).
2. `failManagedRun` → `markRunFailed` → `scoreRunAtStop` persists a score whose outcome is `bankrupt` (`run-manager.ts:250-265`, `run-store.ts:411-481`).
3. `persistManagedRunResult` → `createRunResultRecord(..., failureClass: 'interrupted')` (`run-manager.ts:294-330`, `results.ts:420-451`) → validator throws.
4. The throw is caught by `executeAttemptInner`'s outer catch (`attempt.ts:794-826`), which rethrows `AttemptHarnessFailure`.
5. `orchestrateSeason` catches it, records `harness_error` (`orchestration.ts:434-457`) and rebuilds the manifest from the *opening* state via `recordHarnessFailure` (`orchestration.ts:487-504`, `attempt.ts:236-294`).

So a bankrupt attempt is published as a harness error, excluded, and requires a same-seed replacement
(`rankability.ts:92-97`) with its terminal evidence dropped from the manifest.

Chain in the unmanaged path (no `dataDir`): the manifest with `bankrupt` + `round_budget` is returned directly
(`attempt.ts:722-793`); later, `manifestsToResultRecords` (`src/farmbench/season/reports.ts:207-231`) throws inside
`buildSeasonReport`, which calls it for the all-attempts board (`reports.ts:353-355`) and for the NAV audits
(`reports.ts:372-374`).

**Fix:** first fix BT-01 so a bankruptcy manifest has `failureClass: null`. As a belt-and-braces change, make the
validator's rule explicit about the intended policy: either reject the combination with a message that says the attempt
must be reclassified, or (if a bankrupt run may also fail) allow it while requiring `excludedFromRanking: true` and a
separate `bankruptcyOutcome` field so the score outcome is not overloaded. Add a regression test with a bankrupt
season attempt.
