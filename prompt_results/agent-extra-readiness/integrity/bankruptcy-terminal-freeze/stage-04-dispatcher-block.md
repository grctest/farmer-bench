# Stage 4 - Dispatcher block

Trace `isTerminatedCallBlocked`: are non-reflect, non-`get_` calls blocked after termination on every call?

## Evidence matrix

| Check | Result | Evidence | Class |
| --- | --- | --- | --- |
| Shared predicate used by dispatcher | Yes | `src/farmbench/runner/dispatcher.ts:1196-1206` | source-verified |
| Shared predicate unit-tested | Yes | `tests/unit/runner/invoke-guards.test.ts:8-15` | committed-artifact |
| Direct path shares the same guard order | Yes | `src/farmbench/runner/invoke-guards.ts:1-10` | source-verified |
| Predicate respects `readOnly:false` | **No** | `src/farmbench/runner/invoke-guards.ts:18-20` | source-verified |
| Advertised tools after bankruptcy | Empty list | `src/farmbench/runner/dispatcher.ts:1611-1615` | source-verified |

## Per-stage trace

- **Tool/schema**: any tool name.
- **Registration/availability**: the guard runs before the phase/availability check (`src/farmbench/runner/dispatcher.ts:1196` precedes `:1208`), which is the documented order `... → BANKRUPT → PHASE_NOT_ALLOWED → ...` (`src/farmbench/runner/invoke-guards.ts:5-6`).
- **Handler**: rejected calls return `rejectedToolEnvelope(session,'BANKRUPT',{reason})`.
- **Engine mutation**: none for blocked calls.
- **Scheduler/Night caller**: the dispatcher's `invokeToolCore` is the caller; `invokeDirectTool` delegates to it.
- **Persisted state/invariants**: rejection may count a round (`chargeRound: countRound`) but does not touch ledger/state.
- **Observation/alert**: the agent receives the `BANKRUPT` code and reason.
- **Ledger/NAV**: unchanged for blocked calls.
- **Source symbol**: `src/farmbench/runner/invoke-guards.ts#isTerminatedCallBlocked`, `src/farmbench/runner/dispatcher.ts:1196`.
- **Evidence class**: source-verified; committed-artifact for the unit spec.

## What works

Every ordinary mutation tool is blocked, the same predicate is used on both entry points, and the guard order matches the documented contract. `reflect` and true reads stay callable so the run can close out and be audited.

## What is broken or missing

1. The predicate is name-prefix based, so `get_advice` (a paid mutation) is admitted (F13-1, same root cause as stage 3).
2. `availableTools()` returns `[]` when bankrupt while the guard still permits `reflect`/`get_*`. The advertised list and the enforced policy disagree; an agent that trusts the advertised list will not attempt the very calls the system allows (F13-2).

## Fix

- F13-1: decide on `isReadOnlyTool`, as in stage 3.
- F13-2: in `availableTools`, when bankrupt return the always-callable names (`reflect` plus registered read-only tools) instead of `[]`, so the advertised surface matches the guard.
