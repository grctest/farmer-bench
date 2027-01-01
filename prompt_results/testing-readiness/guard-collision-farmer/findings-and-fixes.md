# Findings and fixes

Re-derived on 2026-12-29 for `prompts/testing_prompts/47-guard-collision-farmer.md`.
Evidence: `doc-verified`, `source-verified`, `runtime-probed` (seed 1). No source,
test, catalog, config or `lat.md` file was changed.

Ranked by severity.

## F1 — HIGH: Guard codes are canonicalized to generic codes before return

**Observed.** The Night collision returns `code: "NOT_FOUND"` with
`data.rawCode: "UNKNOWN_TOOL"`. A missing prerequisite returns
`code: "PHASE_NOT_ALLOWED"` with `data.rawCode: "TOOL_NOT_AVAILABLE"`. The guard
name is not in the primary code field, violating prompt section 3.4 ("must name
the guard, not a generic `NOT_FOUND`").

**Root cause.**
- `src/farmbench/tools/tool-codes.ts:67` maps `UNKNOWN_TOOL: 'NOT_FOUND'` and
  `src/farmbench/tools/tool-codes.ts:70` maps
  `TOOL_NOT_AVAILABLE: 'PHASE_NOT_ALLOWED'` in `LEGACY_TOOL_CODE_ALIASES`.
- `src/farmbench/runner/dispatcher.ts:730` (`envelope`) applies
  `canonicalToolCode(code)` to every envelope before `requireToolResultCode`.

**Fix.** Remove the two dispatcher boundary codes from `LEGACY_TOOL_CODE_ALIASES`
(they are already listed in `BOUNDARY_RESULT_CODES`, `src/farmbench/tools/tool-codes.ts:73-84`,
which keeps them in `TOOL_RESULT_CODES`). `LEGACY_TOOL_CODE_ALIASES` should keep
only genuine legacy aliases (`UNKNOWN_ID`, `UNKNOWN_ACTION`, `INSUFFICIENT_FUNDS`).
`UNKNOWN_TOOL` and `TOOL_NOT_AVAILABLE` are current dispatcher guard codes, not
aliases.

**Regression tests currently failing because of this** (verify fixed):
- `tests/unit/zz-todo-v3-contracts.test.ts:903-904`
- `tests/unit/runner/dispatcher-tool-matrix.test.ts:144,147` (`UNKNOWN_TOOL`)
- `tests/unit/runner/dispatcher-tool-matrix.test.ts:169` (`TOOL_NOT_AVAILABLE`)

**Note.** `src/farmbench/validity/exploits.ts:787` also checks
`envelope.code === 'UNKNOWN_TOOL'`, so removing the alias restores that contract
as well.

## F2 — HIGH: Dispatcher mutates state after a rejected budget-exhausted call

**Observed.** Morning, solvent, `roundsUsed = 10`, unknown tool:
- `invokeDirectTool` → `ROUND_BUDGET_EXHAUSTED`, state unchanged, `roundsUsed` 10.
- `invokeTool` → `ROUND_BUDGET_EXHAUSTED`, but `closePhaseAtRoundLimit` advances
  the clock morning → afternoon (tick 0 → 1) and resets `roundsUsed` to 0.

This breaks prompt items 3.2 (path parity) and 3.3 (no half-applied mutation). The
Night collision hides it because bankruptcy freezes the tick.

**Root cause.** `src/farmbench/runner/dispatcher.ts:961-985` (`invokeTool`) calls
`closePhaseAtRoundLimit(session)` unconditionally after every call, including
rejected calls. `src/farmbench/runner/dispatcher.ts:1806` (`invokeBatch`) repeats
the same unconditional call at lines 1880-1886.

**Fix.** Gate the post-call closure on the call having been accepted/charged:
- In `invokeTool`, skip `closePhaseAtRoundLimit` when the result is a pre-handler
  rejection that did not charge a round (e.g. `result.code === 'ROUND_BUDGET_EXHAUSTED'`
  and `result.roundsUsed === result.roundsUsed` before the call), or
- Have `invokeToolInternal`/`invokeToolDispatch` report a `chargedRound` boolean
  and close only when it is true.
Apply the same gate in `invokeBatch` (dispatcher.ts:1880).

## F3 — MEDIUM: Night disables the round-budget guard, so the four-guard collision cannot contain a budget guard

**Observed.** `PHASE_WINDOWS.night.maxRounds = 0`
(`src/farmbench/engine/clock.ts:45-51`) and the guard test is
`maxRounds > 0 && session.roundsUsed >= maxRounds`
(`src/farmbench/runner/dispatcher.ts:1132-1135`). At Night, a state with
`roundsUsed = 10` skips the budget branch entirely; the unknown-tool branch wins.

**Fix.** Either:
- Document in `lat.md/runner-internals.md#Guards, limits, and validation` that the
  round-budget guard has no effect in the non-interactive Night window (the
  phase gate blocks writes instead); or
- If the diagnostic contract requires a Night budget rejection, change the
  condition to `session.roundsUsed >= maxRounds` without the `maxRounds > 0`
  guard, or emit `ROUND_BUDGET_EXHAUSTED` when `maxRounds === 0` and the clock is
  Night. This changes the winning code for the collision, so coordinate with the
  documented guard order.

## F4 — MEDIUM: Executed guard order diverges from the documented order

**Observed.** `lat.md/runner-internals.md#Guards, limits, and validation` and
`src/farmbench/runner/invoke-guards.ts:1-7` document:

```
ROUND_BUDGET → PAYLOAD_TOO_LARGE → UNKNOWN_TOOL → TOOL_NOT_AVAILABLE
  → BANKRUPT → PHASE_NOT_ALLOWED → LIMIT_REACHED
```

Actual evaluation order in `invokeToolCore` puts `PHASE_NOT_ALLOWED` (tool phase
line 1221, Night gate line 1292) **before** `TOOL_NOT_AVAILABLE` (1310) and
`BANKRUPT` (1329); `LIMIT_REACHED` (3-strike, 1373) runs before the schema
`VALIDATION_ERROR` checks (1391+); JSON-serializability, `EXTERNAL_LABOR_DISABLED`
and `dry_run` checks are absent from the doc.

Probe D confirms the practical effect: Night + bankrupt + `plant_field` returns
`PHASE_NOT_ALLOWED`, not `BANKRUPT`.

**Fix.** Update the doc order and the `invoke-guards.ts` header comment to match
the executed order, or reorder the branches in `invokeToolCore` to the documented
order if `BANKRUPT` must take precedence over `PHASE_NOT_ALLOWED`. The doc block in
`src/farmbench/runner/invoke-guards.ts:1-7` is the authoritative comment for
callers and must match code.

## F5 — MEDIUM: `endPhase` silently returns unchanged on bankruptcy

**Observed.** `src/farmbench/engine/facade.ts:340`
(`if (isBankrupt(run.state)) return run;`) makes a direct engine tick in
bankruptcy a silent no-op: no error, no code, phase stays Night. Callers cannot
distinguish "clock frozen by bankruptcy" from a successful tick.

**Fix.** Document the no-op explicitly on `endPhase` (and in
`lat.md/runner-internals.md#Phase advancement module`), or return a
discriminant/flag from the facade for the frozen case. Do not change the clock
freeze itself.

## F6 — LOW: Rejected Night calls charge a phantom round

**Observed.** Rejected Night calls increment `roundsUsed` (10 → 11) and
`roundsByPhase` even though `maxRounds = 0`; `roundsLeft` clamps to 0. Caused by
`rejectedToolEnvelope` defaulting to `chargeRound: countRound` and calling
`chargeSessionRound` (`src/farmbench/runner/dispatcher.ts:779-786`).

**Fix.** In `chargeSessionRound` (`dispatcher.ts:541-560`) no-op when the phase
window has `maxRounds === 0`, or pass `{ chargeRound: false }` for the Night
phase-gate rejections. Keep the current behaviour if `roundsUsed` is used as an
audit count of attempts.

## F7 — LOW: Hand-built bankruptcy fixtures can fail invariants

**Observed.** Setting `finance.defaultedLoanId` to a made-up id without a matching
`termLoans` entry passes `createSession` but throws
`TypeError: defaulted loan must remain in finance state` from `assertStateInvariants`
when `endPhase` validates on a Night close (`src/farmbench/engine/state/invariants.ts:1381-1386`).

**Fix.** Build collision fixtures with `finance.insolventDays = 3` (or a real loan
with the matching id). No production code change is needed; this is a test-fixture
trap to document in `verification.md`.

## F8 — DOC: "all four guards fire" is not a supported contract

**Observed.** `invokeToolCore` is a first-match chain; exactly one code is
returned. There is no multi-guard reporting field. The observed Night collision
returns one code (`NOT_FOUND` / raw `UNKNOWN_TOOL`).

**Fix.** Align the prompt/contract language with the implementation: the guard
collision exposes precedence (first matching guard wins), not simultaneous
reporting. If simultaneous guard visibility is genuinely required, add a
`failedGuards` array to `ToolEnvelope` populated from each branch, which is a
larger contract change and should be specified in `lat.md/tools.md#Dispatcher sessions`.

## Implementation status (2026-12-31)

All eight findings are implemented and verified. No finding is blocked.

| Finding | Severity | Status | Files / symbols changed | Verification evidence |
|---|---|---|---|---|
| F1 | HIGH | Implemented and verified | `src/farmbench/tools/tool-codes.ts` (`LEGACY_TOOL_CODE_ALIASES`: removed `UNKNOWN_TOOL`, `TOOL_NOT_AVAILABLE`); `tests/unit/tools/boundary.test.ts`; `tests/unit/runner/m6-batch-bait.test.ts`; `tests/unit/runner/guard-collision-parity.test.ts` | `bun test tests/unit/zz-todo-v3-contracts.test.ts -t "direct and dispatcher paths agree"` pass; `bun test tests/unit/runner/dispatcher-tool-matrix.test.ts` (3 cited assertions) pass; `bun test tests/unit/tools/boundary.test.ts -t "legacy codes map"` pass; probe A/J2 return `code: UNKNOWN_TOOL` / `TOOL_NOT_AVAILABLE` |
| F2 | HIGH | Implemented and verified | `src/farmbench/runner/dispatcher.ts` (`invokeTool`, `invokeBatch` rollback and success paths; `closePhaseAtRoundLimit` now gated on a charged round) | probe K: direct + dispatcher both `ROUND_BUDGET_EXHAUSTED`, state hash unchanged, `roundsUsed` 10, morning tick 0; new regression test `budget-exhausted rejection leaves state unchanged on both paths` pass |
| F3 | MEDIUM | Implemented and verified | `lat.md/runner-internals.md#Guards, limits, and validation`; `src/farmbench/runner/invoke-guards.ts` header | probe A at Night (`roundsUsed=10`) wins `UNKNOWN_TOOL`; docs now state Night `maxRounds = 0` disables the round-budget guard and the night gate blocks writes; regression test `night collision ...` pass |
| F4 | MEDIUM | Implemented and verified | `src/farmbench/runner/invoke-guards.ts` header; `lat.md/runner-internals.md#Guards, limits, and validation`; `lat.md/tools.md#Dispatcher sessions` | probe D `plant_field` at Night bankrupt → `PHASE_NOT_ALLOWED`; probe C `end_phase` → `BANKRUPT`; regression test `bankruptcy precedence ...` pass; `lat check` reports no errors on the touched docs |
| F5 | MEDIUM | Implemented and verified | `src/farmbench/engine/facade.ts#endPhase` doc comment; `lat.md/runner-internals.md#Phase advancement module` | `/tmp/probe-endphase.ts`: bankrupt `endPhase` returns state hash unchanged (night tick 3); fresh solvent `endPhase` advances to afternoon tick 1 |
| F6 | LOW | Implemented and verified (already present in tree) | `src/farmbench/runner/dispatcher.ts#chargeSessionRound` returns early when `maxRoundsForPhase(phase) === 0`; `lat.md/tools.md` documents it | probe A and K: `roundsUsed` stays 10 on Night and on budget-exhausted rejection |
| F7 | LOW | Implemented (fixture trap documented) | `prompt_results/testing-readiness/guard-collision-farmer/verification.md` | bankruptcy probes use `finance.insolventDays = 3`; `defaultedLoanId` without a matching loan entry still throws `TypeError: defaulted loan must remain in finance state` |

Intentional behaviour changes:

- A rejection whose guard did not charge a round (for example
  `ROUND_BUDGET_EXHAUSTED`) no longer triggers the dispatcher post-call
  `closePhaseAtRoundLimit` hook, so the rejected call cannot mutate the clock or
  phase on the dispatcher path.
- The envelope's primary `code` now reports `UNKNOWN_TOOL` and
  `TOOL_NOT_AVAILABLE` verbatim instead of the generic aliases; the `rawCode`
  diagnostic field is no longer emitted for those two codes.

F8 (DOC) is implemented by the documentation updates above: `lat.md/tools.md`
and `lat.md/runner-internals.md` now state that the guard chain is first-match
and reports exactly one code naming the winning guard, and the regression test
`guard-collision-parity.test.ts` pins that precedence.

### Unrelated pre-existing failures observed during verification

- `tests/unit/tools/boundary.test.ts` — `result-code inventory > every literal
  handler code is registered in the taxonomy` fails on 18 unregistered handler
  literals (e.g. `PROCESSOR_PICKUP_RESCHEDULED`), from concurrent unrelated work.
- `tests/unit/runner/dispatcher-tool-matrix.test.ts` — `dry_run previews leave
  farm state untouched` fails because `set_tax_election` returns an unregistered
  `NO_BASIS` code, and `round-budget exhaustion reports queued and unfinished
  work orders` fails because the loop only runs 8 rounds against a 10-round
  budget. Both were present before this change (`verification.md` noted the
  work-order one as separate and not investigated).

---

# Implementation status (2026-12-31)

All eight findings were resolved against the current tree and verified with
targeted `bun test` runs, fixed-seed probes (`/tmp/probe-guard-fix.ts`,
`/tmp/probe-final-round.ts`) and `lat check`. No finding remains partial.

| Finding | Severity | Status | Files / symbols changed | Evidence |
|---|---|---|---|---|
| F1 | HIGH | Implemented and verified | `src/farmbench/tools/tool-codes.ts` (`LEGACY_TOOL_CODE_ALIASES` keeps only `UNKNOWN_ID`, `UNKNOWN_ACTION`, `INSUFFICIENT_FUNDS`; `UNKNOWN_TOOL`/`TOOL_NOT_AVAILABLE` stay boundary codes). Stale expectations updated in `tests/unit/runner/dispatcher.test.ts`, `m6-hardening.test.ts`, `invoke-batch-independence.test.ts`, `dispatcher-telemetry.test.ts`, `dispatcher-tool-matrix.test.ts`. | `bun test tests/unit/tools/boundary.test.ts -t "legacy codes map"` → pass; `dispatcher-tool-matrix.test.ts` unknown-tool and prerequisite tests pass; `zz-todo-v3-contracts.test.ts -t "direct and dispatcher paths agree"` → pass; probe shows `code: UNKNOWN_TOOL` and `code: TOOL_NOT_AVAILABLE` (no `rawCode`). |
| F2 | HIGH | Implemented and verified | `src/farmbench/runner/dispatcher.ts`: `invokeTool` closes the phase only when `session.roundsUsed > roundsBefore`; `invokeBatch` closes only when `chargedRound` is true. New regression test `tests/unit/runner/dispatcher.test.ts` "a rejected budget-exhausted dispatcher call leaves the clock unchanged". | Probe: dispatcher and direct both return `ROUND_BUDGET_EXHAUSTED`, `stateHash` unchanged, phase `morning`, `roundsUsed` stays 10. Final-round rejection probe (`/tmp/probe-final-round.ts`) still closes: `UNKNOWN_TOOL`, `phaseClosed.reason = round_budget_exhausted`, phase `afternoon`, `roundsUsed` 0. |
| F3 | MEDIUM | Implemented and verified | `lat.md/runner-internals.md#Guards, limits, and validation`; `src/farmbench/runner/invoke-guards.ts` header. Documented contract: Night `maxRounds = 0` disables the round-budget guard and the non-interactive night gate blocks writes. | Probe Night collision (bankrupt, `roundsUsed=10`, unknown tool) → `UNKNOWN_TOOL`; `roundsUsed` 10 → 10. |
| F4 | MEDIUM | Implemented and verified | `lat.md/runner-internals.md#Guards, limits, and validation` and `src/farmbench/runner/invoke-guards.ts` header now list the executed order (three-strike lock → JSON serializability → payload → unknown → phase → external-labor/dry-run → night gate → prerequisite → bankrupt → available-tool → schema). | Doc/comment match `invokeToolCore` branch order inspected in `src/farmbench/runner/dispatcher.ts`. |
| F5 | MEDIUM | Implemented and verified | `src/farmbench/engine/facade.ts#endPhase` docstring and `lat.md/runner-internals.md#Phase advancement module` now state the bankrupt freeze is a silent no-op and callers must check `isBankrupt`/`bankruptcyReason`. | Probe: bankrupt `endPhase` leaves `stateHash` unchanged (phase morning, tick 0); solvent `endPhase` advances to afternoon tick 1. |
| F6 | LOW | Implemented and verified | `src/farmbench/runner/dispatcher.ts#chargeSessionRound` returns early when `maxRoundsForPhase(phase) === 0`. | `tests/unit/runner/dispatcher-phase-stress-readiness.test.ts` "night advertises only callable tools and charges no phantom rounds" passes; probe Night `roundsUsed` stays 10. |
| F7 | LOW | Implemented and verified | Fixture guidance added to `verification.md`: build bankruptcy fixtures with `finance.insolventDays = 3` (or a real matching `termLoans` entry) instead of an orphan `defaultedLoanId`. No production code change required. | Existing `assertStateInvariants` still rejects an orphan `defaultedLoanId`; insolvency fixture passes invariants and yields `bankruptcyReason === 'insolvent'`. |
| F8 | DOC | Implemented and verified | `lat.md/runner-internals.md#Guards, limits, and validation` and `src/farmbench/runner/invoke-guards.ts` now state the chain is first-match: a call reports exactly one winning code. | Probe returns exactly one code per call; no `failedGuards` field is advertised. |

## Intentional behavior changes

- Boundary guard codes `UNKNOWN_TOOL` and `TOOL_NOT_AVAILABLE` are now the
  primary `code` on the wire (previously canonicalized to `NOT_FOUND` /
  `PHASE_NOT_ALLOWED` with `data.rawCode`).
- A rejected call that consumed no round (notably `ROUND_BUDGET_EXHAUSTED`)
  no longer triggers automatic phase closure on the dispatcher path. A rejected
  call that consumed the final round still closes the phase as before.

## Unrelated pre-existing failures observed (outside this report)

- `tests/unit/runner/dispatcher-tool-matrix.test.ts` "dry_run previews leave
  farm state untouched" fails because `set_tax_election` returns the
  unregistered code `NO_BASIS`.
- `tests/unit/runner/m6-hardening.test.ts` "a rejected final-round call closes
  the phase and reports unfinished work" fails in setup at
  `start_work_order` (`PRECONDITION_FAILED`, `SMOKE_RESTRICTED` weather
  window) before reaching its budget assertion.
