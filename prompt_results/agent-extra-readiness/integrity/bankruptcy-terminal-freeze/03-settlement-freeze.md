# Stage 3 — Settlement freeze

## Question

In the bankrupt state, do settlement calls stop mutating cash, ledger and clock — through the dispatcher, through a transactional batch, through the direct scripted path, and through `endPhase`?

## Intended contract (docs)

`lat.md/tools.md#Dispatcher sessions` says `invokeTool` enforces bankruptcy gates per call and `invokeBatch` is transactional with rollback. `lat.md/runner-internals.md#Guards, limits, and validation` says `isTerminatedCallBlocked` blocks post-bankruptcy calls. `lat.md/design-decisions.md#Immutable state` and `lat.md/finance.md#Ledger` say every money movement is a balanced posting and state is immutable; `lat.md/simulation#Farm state and invariants` says a tick runs only at the phase boundary.

## Observed freeze (all `--seed 1`, fresh session per call)

With `bankruptcyReason = 'loan_default'`, the probe measured `stateHash`, `finance.cashCents`, `ledger.postings.length` and `clock.ticks` before and after each call:

| Call | Code | State unchanged |
|---|---|---|
| `order_input` | `BANKRUPT` | yes |
| `pay_payroll` | `BANKRUPT` | yes |
| `borrow_operating_line` | `BANKRUPT` | yes |
| `buy_land` | `BANKRUPT` | yes |
| `sell_product` | `BANKRUPT` | yes |
| `sell_bulk_lot` | `BANKRUPT` | yes |
| `sell_spot` | `BANKRUPT` | yes |
| `end_phase` | `BANKRUPT` | yes |
| `end_day` | `BANKRUPT` | yes |
| `advance_one_day` | `BANKRUPT` | yes |
| `get_observation`, `get_lender_status`, `get_credit_status` | `OK` | yes |

Baseline before/after the entire probe2 sequence: `cashCents 10000000`, `debtCents 0`, `ledger.postings 1`, `stateHash b6f2b1c0…f89629`, `ticks 0`. `settlementUnchanged: true`. The same result held for all four bankruptcy reasons in probe3 (`blocked.*.unchanged: true` everywhere).

Other execution paths:

- `invokeBatch([get_observation, order_input])` → `['OK','BANKRUPT']`; the batch guard restored the mutable session and no settlement posted (`probe3.json`, all four reasons). Live chain: `src/farmbench/runner/dispatcher.ts#invokeBatch:1479-1545` → `#invokeToolInternal` → `#invokeToolCore` (guard at 1085-1094).
- `invokeDirectTool(session,'order_input',{})` → `code: 'BANKRUPT'` (`probe3.json`); chain: `src/farmbench/runner/scripted.ts#invokeDirectTool:805-817` → the same `invokeToolCore`, so the scripted/reference driver is frozen too.
- `endPhase(run)` returned a run with an identical `stateHash` (`endPhaseUnchanged: true`); `src/farmbench/engine/facade.ts#endPhase:274-277` returns `run` unchanged when `isBankrupt`, so no Night settlement or work-order completion runs.
- `advanceSleepDays(session, run, {wakeInDays:3, interrupt:'critical'})` returned `wakeReason: {reason:'bankrupt'}` with zero simulated days; `src/farmbench/runner/phase-advance.ts#advanceSleepDays:275-305` checks bankruptcy before each step.

## What works

The freeze is real state protection, not an advisory notice: every mutation-capable path (dispatcher, batch, direct, clock advance, sleep cascade) refused the call and left cash, ledger and the state hash bit-identical. The rejection carries `{reason: terminalReason}` (`dispatcher.ts:1088-1091`), so a caller that attempts a mutation learns the specific reason.

## What is broken or missing for an AI agent

- The agent has no way to learn the freeze without first spending a round on a rejected call: the rejection is the only carrier of `reason`, while the observation and prompt are silent (stage 1/2).
- `invokeBatch` returns `OK` for `get_observation` and `BANKRUPT` for `order_input` but rolls the whole batch back — a caller may see a successful read plus a failed write and reasonably expect the read's transcript entry to persist; the code intentionally restores the session (`dispatcher.ts:1527-1545`). This is correct for settlement safety but undocumented at the agent surface.

## Fix

1. No change needed to the freeze itself; keep `bankruptcyReason` as the single predicate at `dispatcher.ts:1086` and `facade.ts:274`.
2. Surface the reason in the observation (stage 1 fix) so the agent does not need a probe call.
3. Add a regression test that snapshots `stateHash`, `cashCents` and `ledger.postings.length` across all four reasons and all four paths (dispatcher/batch/direct/`endPhase`), mirroring the seed-1 fixture table above.

## Evidence citations

`src/farmbench/runner/dispatcher.ts#invokeToolCore:1085-1094`, `#invokeBatch:1479-1545`; `src/farmbench/runner/scripted.ts#invokeDirectTool:805-817`; `src/farmbench/engine/facade.ts#endPhase:274-277`; `src/farmbench/runner/phase-advance.ts#advanceSleepDays:275-305`; `src/farmbench/runner/invoke-guards.ts#isTerminatedCallBlocked:27-28`; probes probe2.json:19-96, probe3.json (`blocked`, `batchCodes`, `directCode`, `endPhaseUnchanged`, `sleepWakeReason`).
