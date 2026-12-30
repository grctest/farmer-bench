# Stage 5 — Freeze

## Scope

After the terminal condition, mutating tools return a bankruptcy code and no further mutation occurs;
terminal-safe reads remain observable.

## Verdict

**Functional.** `bankruptcyReason` is the single authority; the dispatcher rejects non-read-only calls
with `BANKRUPT` before validation, `availableTools` hides mutations, and `endPhase` freezes the clock and
Night. Read-only tools (including `get_insolvency_status` and `get_observation`) remain callable by
design; no mutation path was found post-terminal.

## Evidence matrix

| Gate | Result | Evidence | Class |
|---|---|---|---|
| Exposed | `BANKRUPT` envelope `{reason}` on rejected calls; `get_insolvency_status` readable | `invokeToolCore` | source-verified |
| Reachable | Any terminal state (`bankruptcyReason !== null`) | `bankruptcyReason` | source-verified |
| Executed | Guard runs before tool validation/invocation; clock frozen at the facade and in sleep/day loops | `invokeToolCore`, `endPhase`, `advanceSleepDays` | source-verified |
| Effective | `isTerminatedCallBlocked`: `reflect` allowed; `readOnly:false` blocked; `readOnly:true` or `get_` name allowed; everything else blocked | `isTerminatedCallBlocked` | source-verified |
| Observable & recoverable | `availableTools` returns only terminal-safe tools; `get_insolvency_status` returns the reason; observation reports forced NAV basis | `availableTools`, `get_insolvency_status`, `buildObservation` | source-verified |
| Settled & durable | State is unchanged by blocked calls; committed test asserts same state reference and cash for a blocked `get_advice` | `tests/unit/runner/bankruptcy-gate.test.ts` | committed-artifact |
| Repeatable & economical | Guard is deterministic from persisted finance fields; no re-entry | `bankruptcyReason` | source-verified |

## Complete trace

| Dimension | Detail | Source symbol | Class |
|---|---|---|---|
| Public tool / action & schema | Mutating call → `{ok:false, code:'BANKRUPT', data:{reason}}`. Read-only call → `OK` with its normal payload. | `src/farmbench/runner/dispatcher.ts#invokeToolCore` | source-verified |
| Registration & availability | `availableTools(session)` returns `availableToolsForSession(...).filter(tool => !isTerminatedCallBlocked(tool))` when `isBankrupt`. | `src/farmbench/runner/dispatcher.ts#availableTools` | source-verified |
| Handler | The guard sits ahead of `validateToolArgs` and handler invocation; rejected calls charge no round (`chargeRound: false`). | `src/farmbench/runner/dispatcher.ts#invokeToolCore` | source-verified |
| Engine mutation | None: `endPhase` returns the run unchanged when `isBankrupt(run.state)`; `advanceSleepDays` breaks with `wakeReason:'bankrupt'`; the `end_day` cascade breaks on `isBankrupt`. | `src/farmbench/engine/facade.ts#endPhase`; `src/farmbench/runner/phase-advance.ts#advanceSleepDays`; `src/farmbench/runner/dispatcher.ts` | source-verified |
| Scheduler / Night caller | Night never runs after the terminal condition because `endPhase` short-circuits before `runTick`. | `src/farmbench/engine/facade.ts#endPhase` | source-verified |
| Persisted state & invariants | Trigger fields remain in `FarmState.finance`; no post-terminal write. State invariants are checked before the early return (`assertStateInvariants` when `validate`). | `src/farmbench/engine/state/invariants.ts#assertStateInvariants` | source-verified |
| Observation / alert | `availableTools` keeps read-only discovery; `Observation.finance.navCents` uses forced basis; `forcedWindowDeadline` names the last lawful window. | `src/farmbench/engine/observe.ts#buildObservation`; `src/farmbench/engine/scoring.ts#forcedWindowDeadline` | source-verified |
| Ledger / NAV settlement | No post-terminal ledger entry; NAV basis is forced. | `src/farmbench/engine/scoring.ts#isBankrupt`, `#scoreFarmRun` | source-verified |

## Committed-artifact corroboration (not current proof on its own)

`tests/unit/runner/bankruptcy-gate.test.ts` asserts: (1) a paid `get_advice` call on a defaulted session
returns `BANKRUPT` and leaves the state reference and cash unchanged; (2) `availableTools` contains
`get_insolvency_status` and `get_observation` but not `get_advice`/`plant_field`; (3) a solvent session
keeps read tools callable. Dated artifact, corroborating the source path above.

## Status

- Evidence class: `source-verified` + `committed-artifact`; no `runtime-probed` evidence.
- Outcome: freeze is functional for mutation; terminal-safe reads are intentionally allowed.

