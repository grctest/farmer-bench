# Verification

Re-verified on 2026-12-29 against the current `src/` and `lat.md/` tree with source
inspection and fixed-seed (`--seed 1`) runtime probes. No live model provider was
invoked.

## Evidence classes

- `doc-verified`: requirement read in `lat.md` / `README.md`.
- `source-verified`: named implementation inspected at its file/symbol.
- `runtime-probed`: fixed-seed script executed; output observed.
- `unverified`: not covered.

## Source symbol anchors

| Anchor | File present | Symbol present | Exported | Notes |
|---|---|---|---|---|
| `src/farmbench/runner/invoke-guards.ts#isTerminatedCallBlocked` | yes | yes | yes | read + reflect allowed when terminated |
| `src/farmbench/runner/limits.ts#MAX_ARGS_BYTES` | yes | yes | yes | 64 KiB |
| `src/farmbench/runner/tool-validation.ts#validateToolArgs` | yes | yes | yes | structured issues |
| `src/farmbench/engine/facade.ts#endPhase` | yes | yes | yes | silent no-op when bankrupt (line 340) |
| `src/farmbench/engine/tick.ts#runTick` | yes | yes | yes | advances clock, runs systems, invariants |
| `src/farmbench/engine/scoring.ts#bankruptcyReason` | yes | yes | yes | `loan_default`/`payment_failure_cascade`/`insolvent`/`persistent_negative_cash` |
| `src/farmbench/runner/failure-classification.ts#classifyFailure` | yes | yes | yes | fixed precedence |
| `src/farmbench/tools/tool-codes.ts#canonicalToolCode` | yes | yes | yes | aliases `UNKNOWN_TOOL`→`NOT_FOUND`, `TOOL_NOT_AVAILABLE`→`PHASE_NOT_ALLOWED` |
| `src/farmbench/engine/state/invariants.ts#assertStateInvariants` | yes | yes | yes | validates clock, finance, ledger |
| `src/farmbench/runner/dispatcher.ts#invokeToolCore` | yes | yes | yes | first-match guard chain |
| `src/farmbench/runner/dispatcher.ts#invokeTool` | yes | yes | yes | post-call `closePhaseAtRoundLimit` |
| `src/farmbench/runner/scripted.ts#invokeDirectTool` | yes | yes | yes | thin adapter to `invokeToolCore` |
| `src/farmbench/runner/dispatcher.ts#invokeBatch` | yes | yes | yes | same post-call closure |

## Source files cited

- `src/farmbench/runner/invoke-guards.ts`
- `src/farmbench/runner/limits.ts`
- `src/farmbench/runner/tool-validation.ts`
- `src/farmbench/runner/dispatcher.ts`
- `src/farmbench/runner/scripted.ts`
- `src/farmbench/runner/failure-classification.ts`
- `src/farmbench/tools/tool-codes.ts`
- `src/farmbench/engine/facade.ts`
- `src/farmbench/engine/tick.ts`
- `src/farmbench/engine/scoring.ts`
- `src/farmbench/engine/clock.ts`
- `src/farmbench/engine/state/invariants.ts`

## lat.md references

| Reference | Resolved |
|---|---|
| `lat.md/runner-internals.md#Guards, limits, and validation` | yes (doc order differs from code, F4) |
| `lat.md/runner-internals.md#Failure classification` | yes |
| `lat.md/tools.md#Dispatcher sessions` | yes |
| `lat.md/error-model.md#Error taxonomy` | yes |
| `lat.md/error-model.md#Tool result codes` | yes |
| `lat.md/design-decisions.md#Evidence over claims` | yes |

## Probe recipes (seed 1)

All probes created a base run with `createRun({ seed: 1 })`, created a session with
`createSession`, then set `clock = clockAtTick(3)` for Night and
`finance.insolventDays = 3` (or `defaultedLoanId`) for bankruptcy, and
`session.roundsUsed = 10` for a spent budget.

- `/tmp/probe-guard.ts` — probes A–I: Night collision, morning budget, known
  write tool, phase-mismatched tool, read-only, 3-strike unknown, prereq tool,
  budget/recoverability.
- `/tmp/probe-guard2.ts` — probes J–L: prerequisite canonicalization, solvent
  budget-exhausted path parity, facade `endPhase`.
- `/tmp/probe-guard3.ts` — probes J2, L2, M, N: `manage_livestock` missing
  livestock, facade `endPhase` with `insolventDays`, collision with
  `insolventDays`, `end_phase` collision.
- `/tmp/probe-guard4.ts` — score/invariants on the bankruptcy collision.

Representative observed output (abridged):

```
A-direct      code=NOT_FOUND rawCode=UNKNOWN_TOOL stateChanged=false roundsUsed 10->11
A-dispatcher  code=NOT_FOUND rawCode=UNKNOWN_TOOL stateChanged=false roundsUsed 10->11
B-direct      code=ROUND_BUDGET_EXHAUSTED stateChanged=false roundsUsed 10->10
B-dispatcher  code=ROUND_BUDGET_EXHAUSTED stateChanged=false roundsUsed 10->10
C-direct      code=BANKRUPT stateChanged=false roundsUsed 10->11
D-dispatcher  code=PHASE_NOT_ALLOWED stateChanged=false  (BANKRUPT expected by doc order)
J2-direct     code=PHASE_NOT_ALLOWED rawCode=TOOL_NOT_AVAILABLE
J2-dispatch   code=PHASE_NOT_ALLOWED rawCode=TOOL_NOT_AVAILABLE
K-direct      code=ROUND_BUDGET_EXHAUSTED stateChanged=false roundsUsed=10 phase=morning
K-dispatch    code=ROUND_BUDGET_EXHAUSTED stateChanged=true  roundsUsed=0  phase=afternoon tick=1
L2-endPhase-bankrupt  stateChanged=false phase=night ticks=3
L2-endPhase-solvent   stateChanged=true  phase=morning ticks=4
bankruptcyReason=insolvent invariants=pass
score before/after identical  outcome=bankrupt terminalNav=17398468 cents
```

## Reconciling the real tree with the prompt's expectations

- The prompt asks for "all four guards fire on the same call". The implementation
  returns exactly one code (first match). Verified in source and by probes.
- The prompt's expected guard order matches `lat.md`/`invoke-guards.ts`, but the
  executed order differs (F4).
- The prompt's "specific code, not generic `NOT_FOUND`" fails because of
  canonicalization (F1).

## Pre-existing test failures observed

`bun test tests/unit/runner/dispatcher-tool-matrix.test.ts tests/unit/runner/dispatcher-telemetry.test.ts`
ran 10 tests: 5 pass, 5 fail. Confirmed from the output:

- `tests/unit/runner/dispatcher-tool-matrix.test.ts:136` — round-budget work-order
  diagnostics: `closed` was `undefined`.
- `tests/unit/runner/dispatcher-tool-matrix.test.ts:144` and `:147` — expected
  `UNKNOWN_TOOL`, received `NOT_FOUND`.
- `tests/unit/runner/dispatcher-tool-matrix.test.ts:169` — expected
  `TOOL_NOT_AVAILABLE`, received `PHASE_NOT_ALLOWED`.

Also `bun test tests/unit/zz-todo-v3-contracts.test.ts -t "direct and dispatcher paths agree"`
fails at line 903 (expected `UNKNOWN_TOOL`, received `NOT_FOUND`).

The `UNKNOWN_TOOL`/`TOOL_NOT_AVAILABLE` failures are caused by F1. The work-order
failure is separate and was not investigated in this audit.

## Anchor summary

- All 6 prompt-cited symbols resolve; 0 missing.
- All 12 cited source files exist.
- All 6 cited `lat.md` anchors resolve.
- Probes executed: 4 scripts, 20+ fixed-seed dispatcher/direct calls.
- No source, test, catalog, config or `lat.md` file was modified.
