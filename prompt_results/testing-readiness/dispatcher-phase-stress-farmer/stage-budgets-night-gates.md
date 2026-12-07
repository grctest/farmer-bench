# Stage: phase budgets, Night gates and 3-strike locks

Whether per-phase round limits, phase gating and failure locks are enforced and
legible. Runtime not re-probed; source-verified.

## Evidence matrix

| Gate | Result | Evidence |
| --- | --- | --- |
| Exposed | Yes | `PHASE_WINDOWS`, dispatcher envelopes |
| Reachable | Yes | every tool call |
| Executed | Not re-probed | No runtime probe authorized |
| Effective | Source-verified | guards run in documented precedence |
| Observable | Yes | rejection envelopes carry phase/lock fields |
| Settled/durable | Yes | locks live on the session, cleared per phase |
| Repeatable | Yes | deterministic guard order |

## Trace

- **Tool/schema:** `PHASE_WINDOWS` is defined in `src/farmbench/engine/clock.ts:20`
  and read by `maxRoundsForPhase` (`runner/dispatcher.ts:188-192`).
- **Registration/availability:** `isToolAvailableInPhase` gates tools per phase,
  used at `dispatcher.ts:1089`.
- **Handler:** `invokeToolCore` (`dispatcher.ts:997`) is the single execution
  path; the guard precedence is documented in
  `runner/invoke-guards.ts:1-10`: `ROUND_BUDGET_EXHAUSTED → PAYLOAD_TOO_LARGE →
  UNKNOWN_TOOL → TOOL_NOT_AVAILABLE → BANKRUPT → PHASE_NOT_ALLOWED →
  LIMIT_REACHED`.
- **Engine mutation:** a Night-phase mutating call is rejected before any
  handler runs (`PHASE_NOT_ALLOWED`); read-only calls and dry-runs stay callable.
- **Scheduler/Night caller:** n/a.
- **Persisted state/invariants:** `session.failureCounts` and
  `session.lockedCalls` hold the 3-strike lock; `session.idempotency` clears at
  phase boundaries (`dispatcher.ts:795,1408,1557,1583`).
- **Observation/alert:** on the third identical failing call the envelope
  returns `LIMIT_REACHED` with `lockedUntilPhase` and
  `clearingPhase`/`expectedRecoveryTick` from `phaseLockRecovery`
  (`dispatcher.ts:1064-1072,1242-1250,150-158`).
- **Ledger/NAV:** n/a; guards precede handlers.
- **Evidence class:** source-verified.

## Notes

- `maxRoundsForPhase` returns `PHASE_WINDOWS[phase].maxRounds`, so a phase with
  zero rounds rejects immediately while still allowing phase-advance tools.
- `lockedUntilPhase` is the literal `'next phase'`; the real clearing phase is
  `clearingPhase` in the same payload (see finding DPF-01).
