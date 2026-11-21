# Phase budgets

**Verdict: GUARDED.** Per-phase round limits are enforced and reported; the 3-strike lock reports `lockedUntilPhase`, but only as the fixed string `'next phase'`.

### Intent (docs)

`lat.md/simulation.md#Phase clock` — four phases, `PHASE_WINDOWS` gives morning/afternoon/evening interactive round limits and night zero rounds; `invokeToolCore` enforces at the tool boundary. `lat.md/tools.md#Dispatcher sessions` — sessions carry mutable run context with budgeted invocation. `lat.md/tools.md#Observations` — "Phase-lock rejections report `lockedUntilPhase` so an agent knows a 3-strike call lock clears at the next phase." `lat.md/runner-internals.md#Guards, limits, and validation` — hard limits in `limits.ts`.

### Reality (source)

- `src/farmbench/engine/clock.ts:20-49` — `PHASE_WINDOWS`: morning 5, afternoon 4, evening 4, night 0 (`interactive:false`). `src/farmbench/engine/clock.ts:52` — `MAX_REFLECTION_ROUNDS = 3`.
- `src/farmbench/runner/limits.ts:10-22` — `MAX_ARGS_BYTES` 64 KiB, `MAX_TOOL_CALLS_PER_ROUND` 12, `MAX_CALL_ID_CHARS` 256, `MAX_TRANSCRIPT_ENTRIES` 5,000, `MAX_TOOL_RESULT_BYTES` 512 KiB.
- `src/farmbench/runner/dispatcher.ts:129-146` — `maxRoundsForPhase`, `withCurrentRoundMetadata` publish `roundsUsed`/`roundsLeft` on every envelope.
- `src/farmbench/runner/dispatcher.ts:557-617` — `closePhaseAtRoundLimit` auto-advances the phase at the limit and returns `phaseClosed {reason:'round_budget_exhausted', phase, nextPhase, queuedWorkOrderIds, unfinishedWorkOrderIds}`.
- `src/farmbench/runner/dispatcher.ts:805-818` — `ROUND_BUDGET_EXHAUSTED` for calls beyond the budget (except `end_phase`/`end_day`). `src/farmbench/runner/dispatcher.ts:1029-1044` — 3rd identical failing call → `LIMIT_REACHED` with `lockedUntilPhase:'next phase'`. `src/farmbench/runner/dispatcher.ts:1252-1262` — success clears `failureCounts`; failure increments. Locks/failure counts are cleared at phase close (`:606-608`), `end_phase` (`:1217-1219,1243-1245`) and `end_day` (`:1102-1104`).
- `src/farmbench/runner/invoke-guards.ts:10-18,27-29` — guard precedence table and `isTerminatedCallBlocked`.
- `src/farmbench/runner/dispatcher.ts:863,1038` — **only** two occurrences of `lockedUntilPhase` in `src/`, both the literal `'next phase'`; `src/farmbench/engine/observe.ts#buildObservation` does not emit it.

### Observed (seed 1, probe1)

Opening state hash `e218760234e37124fc86254ba96f3943664690951a73ac068e85f9d6155838ac`.

| Call # (`get_observation`) | code | roundsUsed | roundsLeft | state hash (prefix) | phase after |
|---|---|---|---|---|---|
| 1 | OK | 1 | 4 | `e2187602…` | morning |
| 2 | OK | 2 | 3 | `e2187602…` | morning |
| 3 | OK | 3 | 2 | `e2187602…` | morning |
| 4 | OK | 4 | 1 | `e2187602…` | morning |
| 5 | OK | 5 | 0 | `85fa4e1d…` | **afternoon** (tick 1) |
| 6 | OK | 1 | 3 | `85fa4e1d…` | afternoon |

5th call `phaseClosed = {reason:'round_budget_exhausted', phase:'morning', nextPhase:'afternoon', queuedWorkOrderIds:[], unfinishedWorkOrderIds:[]}`. Telemetry after saturation: `phase:'afternoon'`, `roundsUsed:1`, `toolCallCounts.get_observation:6`, `transcriptLength:6`.

Three-strike probe (`definitely_not_a_registered_tool`, `{marker:7}`): calls 1–2 `UNKNOWN_TOOL`/`rejected`; call 3 and 4 `LIMIT_REACHED`/`rejected` with `data.lockedUntilPhase:'next phase'`. After one `end_phase`, the same call returns `UNKNOWN_TOOL` again (lock cleared).

### Cross-relevance

- `agent-readiness-v2/identity-preserved-contract-grain-farmer/stage-1-orientation.md:26` and `large-crew-multi-foreman-farmer/stage-3-crew-configuration.md:25` note reads consuming round budgets; `custom-hire-operator-farmer/findings-and-fixes.md:123-126` F16 records the 3-strike lockout punishing normal capped jobs — current code returns `OK` for capped jobs so the counter is cleared.
- `agent-readiness-v2/solo-diy-farmer/stage-3-work-orders-and-labor.md:27` and `findings-and-fixes.md:85-87` (N1): rejected reflection calls charge rounds and can lock out `reflect`. Current `rejectedToolEnvelope` (`dispatcher.ts:545-555`) exempts read-only rejections in reflection, and the reflection filter (`dispatcher.ts:409-424`) allows `get_` reads — N1 is **fixed** in current code (probe: `reflect` still returned `OK` after rejected reads).
- `agent-readiness-v2/perennial-orchard-vineyard-farmer/stage-3-annual-care.md:24` cites `lockedUntilPhase` as the convention other gates should match; it remains a string here.

### Assessment

The behaviour is **guarded**: budgets cannot be overrun, the agent is told how many rounds remain, and the phase auto-advances with an explicit `phaseClosed` reason. The only soft spot is the untyped lock-clear signal (`'next phase'`), which tells the agent a lock clears but not the exact phase/tick — see finding F-03.
