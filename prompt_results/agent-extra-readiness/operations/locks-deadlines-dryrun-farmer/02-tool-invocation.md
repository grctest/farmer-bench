# 2. Tool invocation — documented result codes for blocked and locked calls

**Question:** does `invokeTool` return documented result codes for a blocked or locked call?

**Verdict:** yes. The dispatcher returns structured envelopes (never throws for agent mistakes) for unknown tools, phase-blocked tools, invalid schemas, dry-run refusals and the 3-strike lock.

## Documented contract

- `lat.md/error-model.md#Tool result codes` (line 17) — `TOOL_RESULT_CODES` is the accepted union, `requireToolResultCode` narrows at the dispatcher seam, and `toolStatusForCode` maps a code to `ok`/`queued`/`partial`/`rejected`/`error`.
- `lat.md/tools.md#Observations` (line 33) — "Phase-lock rejections report `lockedUntilPhase` so an agent knows a 3-strike call lock clears at the next phase."

## Source trace (live callers)

- `invokeTool` (`src/farmbench/runner/dispatcher.ts:961`) → `invokeToolInternal` (line 990) → `invokeToolDispatch` (line 1030) → `invokeToolCore` (line 1122).
- Live callers of `invokeTool`: `src/farmbench/providers/session.ts:1359,1384`, `src/farmbench/runner/play.ts:246,259,280,287`, `src/farmbench/runner/personas.ts:793,806,808`, `src/farmbench/runner/scripted.ts:193,967`, `src/farmbench/runner/delegation.ts:299`, `src/farmbench/runner/scripted.ts`/`dispatcher-scripted.ts`.
- Guard order in `invokeToolCore`: round budget → JSON/payload → unknown tool → phase availability → external-labor gate → dry-run admission (`dispatcher.ts:1248`) → undefined args → night gate → prerequisite → bankruptcy → available-tools check → **3-strike lock check** (`dispatcher.ts:1191` for unknown tools, `1369` for known tools) → shape/schema validation → handler.
- Failure counting after the handler: `dispatcher.ts:1739-1747` increments `failureCounts` on any non-ok status and records `lockedCalls` at 3; phase changes clear both (`840-841`, `1544-1545`, `1700-1701`, `1727-1728`).

## Runtime evidence (`seed: "1"`)

From `probes/probe-locks.seed1.out` (known failing tool `unlay_machine` with a missing machine id):

| Attempt | `ok` | `code` | `roundsUsed` | Notes |
|---|---|---|---|---|
| 1 | false | `UNKNOWN_MACHINE` | 1 | handler rejection, state hash unchanged |
| 2 | false | `UNKNOWN_MACHINE` | 2 | state hash unchanged |
| 3 | false | `LIMIT_REACHED` | 3 | `lockedUntilPhase: "next phase"`, `clearingPhase: "afternoon"`, `expectedRecoveryTick: 1` |

After `end_phase` (clock → afternoon, tick 1) the same call returned `UNKNOWN_MACHINE` again, proving the lock clears on the phase boundary.

Unknown-tool probe: `no_such_tool_probe` → two `NOT_FOUND` calls (`rawCode: "UNKNOWN_TOOL"`), then `LIMIT_REACHED` with the same lock metadata. Other boundary codes were also observed: `get_observation` with `dry_run: true` → `VALIDATION_ERROR` at `/dry_run`; night-phase mutation → `PHASE_NOT_ALLOWED` (from earlier probes in the same suite, `four-phase-clock-farmer/probes`).

## What works

- Every blocked/locked call returns a structured envelope with a documented code; no harness error leaks to the agent.
- `toolStatusForCode` maps `LIMIT_REACHED` and domain codes to `rejected`, and `ok` is false, so agents can branch on `ok`/`status`/`code`.
- Round budget is charged on rejections, so a failure loop cannot spin forever.

## What is broken or missing

- The lock-check ordering is subtle: known tools are locked on the **third** identical call before argument validation runs; unknown tools do the same via a duplicated branch (`dispatcher.ts:1189-1206`). The two branches duplicate the lock payload construction and could drift (both currently emit the same fields).
- No code-level finding blocks an agent; the finding in this stage is documentation/test coverage (F8: no test asserts the known-tool lock payload or `lockedUntilPhase`).

## Evidence classes

- `docs-verified`, `source-verified`, `runtime-probed` (`probes/probe-locks.seed1.out`), `test-verified` (`dispatcher.test.ts > the third identical unknown call is locked for the phase`).
