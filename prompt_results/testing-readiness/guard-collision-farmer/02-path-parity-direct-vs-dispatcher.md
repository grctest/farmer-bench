# Path parity: direct vs dispatcher

## How the two paths relate

- `src/farmbench/runner/scripted.ts#invokeDirectTool` (`scripted.ts:990-1005`)
  is a thin adapter: it calls `invokeToolCore(session, name, args, undefined,
  true)`, projects the result through `observationWithSessionContext`, and
  returns `{ok, code, data}`. Its comment states that it deliberately omits
  envelopes, transcripts and call ids.
- `src/farmbench/runner/dispatcher.ts#invokeTool` (`dispatcher.ts:944-966`)
  runs the same core through `invokeToolInternal` → `invokeToolDispatch`
  (`dispatcher.ts:1047`) and adds call-id length/fingerprint checks,
  idempotency, envelope projection, result bounding and transcript recording
  (`dispatcher.ts:1004-1070`).

Guard precedence is therefore shared by construction, not duplicated.

## Runtime parity matrix (seed 1)

Each row ran the same tool and args on two independently cloned seed-1
sessions, one through each path.

| Setup | direct | dispatcher | state changed |
| --- | --- | --- | --- |
| morning, budget+unknown+bankrupt | `ROUND_BUDGET_EXHAUSTED` | `ROUND_BUDGET_EXHAUSTED` | no |
| morning, budget+bankrupt, known mutation | `ROUND_BUDGET_EXHAUSTED` | `ROUND_BUDGET_EXHAUSTED` | no |
| morning, unknown+bankrupt | `NOT_FOUND` (raw `UNKNOWN_TOOL`) | `NOT_FOUND` (raw `UNKNOWN_TOOL`) | no |
| night, unknown+bankrupt | `NOT_FOUND` (raw `UNKNOWN_TOOL`) | `NOT_FOUND` (raw `UNKNOWN_TOOL`) | no |
| night, bankrupt, known Night mutation | `PHASE_NOT_ALLOWED` | `PHASE_NOT_ALLOWED` | no |
| night, bankrupt, morning-only tool | `PHASE_NOT_ALLOWED` | `PHASE_NOT_ALLOWED` | no |
| night, bankrupt, read-only `get_observation` | `OK` | `OK` | no |
| morning, bankrupt, known mutation | `BANKRUPT` | `BANKRUPT` | no |
| morning, bankrupt, `end_phase` | `BANKRUPT` | `BANKRUPT` | no |

All `runtime-probed`. State equality was checked with a canonical hash of
`session.run.state` before and after each call; every row was unchanged. A
rejected call does advance session counters (`roundsUsed` +1 in the tables
above), but never `FarmState` or the ledger.

## Recoverability

After a `NOT_FOUND` rejection on a bankrupt Night session, a `get_observation`
call in the next round returned `OK` (`runtime-probed`). The dispatcher also
clears `failureCounts`, `lockedCalls`, `idempotency` and
`callIdFingerprints` on a phase transition (`dispatcher.ts:1501-1507`,
`1685-1690`), so a three-strike lock does not outlive its phase.

## Differences that are not guard divergence

- Direct mode has no idempotency cache and no transcript (`scripted.ts:995-998`
  says so explicitly). An identical direct call re-executes and can charge
  another round; the dispatcher replays a cached envelope. Guard codes still
  agree for fresh calls.
- Direct mode returns no envelope metadata (`roundsLeft`, `phaseClosing`,
  `availableTools`, `stateHashBefore`); it returns `code`/`data` only.
- The dispatcher caches failed envelopes on the single-call path
  (`dispatcher.ts:1069`) while `invokeBatch` caches only successful ones
  (`dispatcher.ts:1855`) - see F3.
