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

## Post-implementation verification (2026-12-31)

Re-ran the affected checks after implementing F1–F8.

### Commands and results

| Command | Result |
|---|---|
| `bun test tests/unit/zz-todo-v3-contracts.test.ts -t "direct and dispatcher paths agree"` | pass (1 pass, 0 fail) |
| `bun test tests/unit/tools/boundary.test.ts -t "legacy codes map"` | pass (1 pass, 0 fail) |
| `bun test tests/unit/runner/m6-batch-bait.test.ts` | pass (2 pass, 0 fail) |
| `bun test tests/unit/runner/guard-collision-parity.test.ts` | pass (4 pass, 0 fail; new regression file) |
| `bun test tests/unit/runner/dispatcher-tool-matrix.test.ts` | 6 pass, 2 fail — the three cited assertions (`unknown tools ...`, `inactive prerequisites ...`, `wrong-phase ...`) now pass; two unrelated pre-existing failures remain (see below) |
| `bunx biome check <touched source/test files>` | no errors on touched files |
| `bunx lat check` | the touched `runner-internals.md` / `tools.md` sections report no errors; 262 pre-existing unrelated errors remain across the concurrently-edited tree |

### Probes (seed 1, current tree)

- `/tmp/probe-guard-fixed.ts`:
  - A (Night, bankrupt, `roundsUsed=10`, `no_such_tool`): direct + dispatcher
    → `code=UNKNOWN_TOOL`, state unchanged, `roundsUsed` 10→10.
  - B (Morning, bankrupt, `roundsUsed=10`, `no_such_tool`): both
    `ROUND_BUDGET_EXHAUSTED`.
  - C/D: Night bankrupt `end_phase` → `BANKRUPT`; `plant_field` →
    `PHASE_NOT_ALLOWED`.
  - K (Morning solvent, `roundsUsed=10`, `no_such_tool`): direct and dispatcher
    both `ROUND_BUDGET_EXHAUSTED`, state unchanged, phase `morning→morning`,
    tick `0→0`, `roundsUsed=10`.
  - E (Night bankrupt after rejection): `get_fields` → `OK`.
- `/tmp/probe-j2.ts` (no livestock, `manage_livestock`): both paths
  `code=TOOL_NOT_AVAILABLE`, `prerequisite: livestock`.
- `/tmp/probe-endphase.ts`: bankrupt `endPhase` returns state hash unchanged
  (night, tick 3); `/tmp/probe-endphase2.ts`: fresh solvent `endPhase` advances
  to afternoon, tick 1.

### Fixture trap (F7)

Build bankruptcy fixtures with `finance.insolventDays = 3` (or a real loan with a
matching `finance.termLoans` entry). Setting `defaultedLoanId` to a made-up id
without the matching loan passes `createSession` but throws
`TypeError: defaulted loan must remain in finance state` from
`assertStateInvariants` when `endPhase` validates on a Night close.

### Remaining unrelated failures

- `tests/unit/tools/boundary.test.ts`: `result-code inventory > every literal
  handler code is registered in the taxonomy` — 18 unregistered handler literals
  (e.g. `PROCESSOR_PICKUP_RESCHEDULED`), from concurrent unrelated work.
- `tests/unit/runner/dispatcher-tool-matrix.test.ts`: `dry_run previews leave
  farm state untouched` (`set_tax_election` returns unregistered `NO_BASIS`) and
  `round-budget exhaustion reports queued and unfinished work orders` (8 rounds
  loop against a 10-round budget).

---

## Verification after implementation (2026-12-31)

Re-ran the targeted tests and fixed-seed probes against the current tree.

### Fixed-seed probes

`bun run /tmp/probe-guard-fix.ts` (seed 1):

```
{
  "F1_unknown": { "code": "UNKNOWN_TOOL", "ok": false },
  "F1_unknown_direct": { "code": "UNKNOWN_TOOL" },
  "F1_prereq": { "code": "TOOL_NOT_AVAILABLE", "domains": ["farm", "machinery", "storage"] },
  "F2_dispatch": { "code": "ROUND_BUDGET_EXHAUSTED", "stateChanged": false, "phase": "morning", "roundsUsed": 10, "phaseClosed": false },
  "F2_direct":   { "code": "ROUND_BUDGET_EXHAUSTED", "stateChanged": false, "phase": "morning", "roundsUsed": 10 },
  "F3_night_collision": { "code": "UNKNOWN_TOOL", "stateChanged": false, "roundsUsedBefore": 10, "roundsUsedAfter": 10, "bankrupt": "insolvent", "phase": "night" },
  "recoverability_read": { "code": "OK", "ok": true },
  "F6_night_charge": { "code": "OK", "roundsUsedAfter": 10 },
  "F5_endPhase_bankrupt": { "stateChanged": false, "phase": "morning", "ticks": 0 },
  "F5_endPhase_solvent":  { "stateChanged": true,  "phase": "afternoon", "ticks": 1 }
}
```

`bun run /tmp/probe-final-round.ts` (seed 1; 9 reads then a rejected unknown call):

```
{
  "code": "UNKNOWN_TOOL",
  "phaseClosed": { "reason": "round_budget_exhausted", "phase": "morning", "nextPhase": "afternoon", "queuedWorkOrderIds": [], "unfinishedWorkOrderIds": [] },
  "phase": "afternoon",
  "roundsUsed": 0
}
```

### Targeted test commands and results

| Command | Result |
|---|---|
| `bun test tests/unit/runner/dispatcher.test.ts` | pass (exit 0) |
| `bun test tests/unit/runner/dispatcher.test.ts -t "round budget, serialization"` | 1 pass |
| `bun test tests/unit/runner/dispatcher.test.ts -t "rejected budget-exhausted dispatcher call"` | 1 pass (new regression test) |
| `bun test tests/unit/runner/dispatcher.test.ts -t "third identical unknown call"` | 1 pass |
| `bun test tests/unit/runner/dispatcher.test.ts -t "cached guard rejection"` | 1 pass |
| `bun test tests/unit/runner/dispatcher-tool-matrix.test.ts` | 7 pass, 1 fail (`dry_run previews`: unrelated `set_tax_election` → `NO_BASIS`) |
| `bun test tests/unit/runner/dispatcher-tool-matrix.test.ts -t "round-budget exhaustion reports"` | 1 pass (loop bound corrected to `PHASE_WINDOWS.morning.maxRounds`) |
| `bun test tests/unit/runner/dispatcher-telemetry.test.ts` | 3 pass |
| `bun test tests/unit/runner/invoke-batch-independence.test.ts` | 8 pass |
| `bun test tests/unit/runner/dispatcher-phase-stress-readiness.test.ts` | 7 pass |
| `bun test tests/unit/runner/m6-hardening.test.ts -t "third identical failing call"` | 1 pass |
| `bun test tests/unit/runner/m6-hardening.test.ts -t "rejected final-round call"` | 1 fail (unrelated setup: `start_work_order` → `PRECONDITION_FAILED` / `SMOKE_RESTRICTED`) |
| `bun test tests/unit/zz-todo-v3-contracts.test.ts -t "direct and dispatcher paths agree"` | 1 pass |
| `bun test tests/unit/tools/boundary.test.ts -t "legacy codes map"` | 1 pass |
| `bunx biome check tests/unit/runner/dispatcher.test.ts tests/unit/runner/m6-hardening.test.ts tests/unit/runner/invoke-batch-independence.test.ts tests/unit/runner/dispatcher-telemetry.test.ts tests/unit/runner/dispatcher-tool-matrix.test.ts` | checked 5 files, no fixes |
| `lat check` | 262 pre-existing errors across the tree; none in `lat.md/runner-internals.md`, `src/farmbench/runner/invoke-guards.ts` or `src/farmbench/tools/tool-codes.ts` |

### Fixture guidance (F7)

When building a bankruptcy collision fixture, set `finance.insolventDays = 3`
(or add a real `finance.termLoans` entry matching `defaultedLoanId`). An orphan
`defaultedLoanId` passes `createSession` but throws
`TypeError: defaulted loan must remain in finance state` from
`assertStateInvariants`.

### Remaining failures (out of scope)

- `dispatcher-tool-matrix.test.ts` "dry_run previews leave farm state
  untouched": `set_tax_election` returns unregistered code `NO_BASIS`
  (result-code taxonomy, unrelated to the guard collision).
- `m6-hardening.test.ts` "a rejected final-round call closes the phase and
  reports unfinished work": seed draws `SMOKE_RESTRICTED`, so its setup
  `start_work_order` returns `PRECONDITION_FAILED` before the budget check.
