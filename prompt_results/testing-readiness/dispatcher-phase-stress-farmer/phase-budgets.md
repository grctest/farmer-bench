# Stage 1 — Phase budgets

## Scope

Per-phase round limits, round budget exhaustion, automatic phase closure, `lockedUntilPhase`, three-strike locking, and round/lock telemetry.

## Documented contract

- `lat.md/simulation.md` (Phase clock): morning 10 rounds, afternoon 10, evening 10, night 0, reflection 10 (`MAX_REFLECTION_ROUNDS`), `MAX_ROUNDS_PER_DAY` = 40. `invokeToolCore` caps use; once `roundsUsed` reaches the limit only `end_phase`/`end_day` remain callable and everything else returns `ROUND_BUDGET_EXHAUSTED`.
- `lat.md/tools.md` (Dispatcher sessions): three-strike lock on identical failing calls (`LIMIT_REACHED` with `lockedUntilPhase: 'next phase'`), `phaseLocks` telemetry.
- `lat.md/runner-internals.md` (Guards, limits, and validation): guard order `ROUND_BUDGET → PAYLOAD_TOO_LARGE → UNKNOWN_TOOL → TOOL_NOT_AVAILABLE → BANKRUPT → PHASE_NOT_ALLOWED → LIMIT_REACHED`; three-strike failures publish `clearingPhase` and `expectedRecoveryTick`.
- `lat.md/error-model.md` (Tool result codes): boundary/dispatcher rejections stay retryable agent outcomes.

## Source inspected

- `src/farmbench/engine/clock.ts#PHASE_WINDOWS`, `#MAX_REFLECTION_ROUNDS`, `#MAX_ROUNDS_PER_DAY`, `#isInteractivePhase`.
- `src/farmbench/runner/dispatcher.ts#invokeTool`, `#invokeToolInternal`, `#invokeToolDispatch`, `#invokeToolCore`, `#chargeSessionRound`, `#closePhaseAtRoundLimit`, `#envelopeAfterBudgetClosure`, `#sessionOperatorTelemetry`, `#phaseLockRecovery`.
- `src/farmbench/engine/observe.ts#buildObservation` (the `rounds` view is passed through via `options.rounds`; the dispatcher attaches it through `withObservationRounds` in `invokeToolCore`).
- `src/farmbench/tools/tool-codes.ts#withObservationRounds`, `#PhaseLockView`.
- `src/farmbench/runner/limits.ts#MAX_CALL_ID_CHARS`, `#MAX_ARGS_BYTES`.

## Runtime observations (seed `1`)

Probes: `probes/probe-dispatcher-stress.seed1.ts` (section `budgetsAndLocks`) and `probes/probe-targeted.seed1.ts` (section `handlerStrikes`).

### Phase windows

```json
{"morning":{"maxRounds":10,"interactive":true},"afternoon":{"maxRounds":10,"interactive":true},"evening":{"maxRounds":10,"interactive":true},"night":{"maxRounds":0,"interactive":false}}
```

`MAX_ROUNDS_PER_DAY` = 40, `MAX_REFLECTION_ROUNDS` = 10.

### Filling the morning budget

| Call | Code | Status | roundsUsed | roundsLeft | phaseClosing | phaseClosed | Clock after |
|---|---|---|---|---|---|---|---|
| 1-8 | `OK` | `ok` | 1-8 | 9-2 | false | none | day 1 morning |
| 9 | `OK` | `ok` | 9 | 1 | true (advisory `ROUND_BUDGET_LOW`) | none | day 1 morning |
| 10 | `OK` | `ok` | 10 | 0 | false | `round_budget_exhausted`, `phase: morning`, `nextPhase: afternoon` | day 1 afternoon, tick 1 |
| 11 | `OK` | `ok` | 1 | 9 | false | none | day 1 afternoon |

- State hash changed on auto-closure from `05f4e207cc50c37cb50d3d7670b796df3d6a253896de6602945275403f490c29` (opening) to `2fd19c9d9f6c79207433e4acd3e55d9ffc3c2ab34e649bc6db46aedd7524109f` (morning closed, afternoon started).
- `get_observation` payload carries `rounds: {used: 1, left: 9, max: 10, phase: 'afternoon'}` and `phaseLocks: []`.
- The round guard itself was confirmed through `invokeToolCore` with `roundsUsed = 10`: `get_observation` returned `ROUND_BUDGET_EXHAUSTED` (`status: rejected`, `roundsLeft: 0`), while `end_phase` bypassed the guard and returned `OK`, advancing to afternoon tick 1.

**Intent vs implementation:** through the public `invokeTool` path an agent never receives `ROUND_BUDGET_EXHAUSTED`; the 10th call auto-closes the phase and returns `phaseClosed`. The guard is reachable only from a forced/over-budget session or direct `invokeToolCore`. This prevents opaque dead ends (good) but is a small difference from the prompt's phrasing.

### Three-strike lock — unknown tool

Three identical calls to `ghost_tool` (`{probe: 1}`) with distinct `callId`s:

| Call | Code | Status | roundsUsed | Code data |
|---|---|---|---|---|
| 1 | `NOT_FOUND` | `rejected` | 1 | — |
| 2 | `NOT_FOUND` | `rejected` | 2 | — |
| 3 | `LIMIT_REACHED` | `rejected` | 3 | `lockedUntilPhase: "next phase"`, `clearingPhase: "afternoon"`, `expectedRecoveryTick: 1` |

- `sessionOperatorTelemetry(session).phaseLocks` published `[{tool:"ghost_tool", failureCount:2, clearingPhase:"afternoon", expectedRecoveryTick:1}]`; `get_observation` exposed the same `phaseLocks` list.
- After `end_phase`, telemetry `phaseLocks` is empty — the lock clears at the next phase as advertised.
- Note the telemetry `failureCount` reports 2 (the two recorded failures); the third call is the lock trigger and is not incremented.

### Three-strike lock — known tool with handler failure

Three identical `record_spill` calls with `{}` (schema-valid, rejected by the handler):

| Call | Code | Status |
|---|---|---|
| 1 | `VALIDATION_ERROR` | `rejected` |
| 2 | `VALIDATION_ERROR` | `rejected` |
| 3 | `LIMIT_REACHED` | `rejected` |

The lock key was `record_spill:12ab4c4a...`, `failureCounts` was 2, `lockedCalls` held the key, and operator telemetry exposed the lock.

### Gap: pre-handler rejections do not lock

Three identical `plant_field` calls with schema-invalid args (`{fieldId:"NO-SUCH-FIELD", cropId:"corn"}`, missing `seed_units`) returned `VALIDATION_ERROR` all three times; no `LIMIT_REACHED` and no `phaseLocks` entry. The failure-count check sits before schema validation, but the validation rejection returns directly from `invokeToolCore` without incrementing `failureCounts`, so only unknown tools and handler-executed failures accumulate strikes. This contradicts the broad "identical failing calls" wording in `lat.md/tools.md` and allows an agent to spend the whole phase budget on invalid calls without ever locking. See [findings-and-fixes.md](findings-and-fixes.md) F-3.

## Verdict for stage 1

**Pass with findings.** Per-phase budgets, auto-closure, `phaseClosed`, `lockedUntilPhase`, and `phaseLocks` telemetry all match the documented mechanics. The only behavioural gap is that validation/pre-handler rejections do not count toward the three-strike lock.
