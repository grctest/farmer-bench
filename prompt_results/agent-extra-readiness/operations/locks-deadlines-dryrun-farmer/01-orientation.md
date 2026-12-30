# 1. Orientation — deadlines and locks before the agent acts

**Question:** do observations surface deadlines and any active three-strike locks before the agent acts?

**Verdict:** deadlines **yes**; active three-strike locks **yes via `get_observation`**, but not through the engine's `buildObservation` itself.

## Documented contract

- `lat.md/tools.md#Observations` (line 25) — the observation projects "deadlines" and says "Phase-lock rejections report `lockedUntilPhase` so an agent knows a 3-strike call lock clears at the next phase. Deadlines also include state-backed contract, insurance, certification, lease and compliance dates on a 60-day horizon, while obligations and scheduled items stay within three days."
- `lat.md/tool-domains.md#Dry run` (line 19) — dry-run previews are the documented way to validate a plan without mutating state.

## Source trace (live callers)

| Element | Where | Live caller chain |
|---|---|---|
| `deadlines` projection | `src/farmbench/engine/observe-views.ts:7683` (`buildObservationTail`), published at `src/farmbench/engine/observe.ts:6563` | `buildObservation` (`src/farmbench/engine/observe.ts:5509`) ← `get_observation` handler (`src/farmbench/tools/registry/observe.ts:350`) ← dispatcher `invokeTool` (`src/farmbench/runner/dispatcher.ts:961`) |
| Near-term obligation/scheduled filter | `NEAR_TERM_DEADLINE_DAYS = 3` (`observe-views.ts:141`), named horizon `NAMED_DEADLINE_HORIZON_DAYS = 60` (`observe-alerts.ts:362`) | both consumed inside `buildObservationTail` |
| Lock injection | `withObservationRounds` (`src/farmbench/tools/tool-codes.ts:113`) | `invokeToolCore` (`dispatcher.ts:1685`) wraps only `get_observation` results; `sessionOperatorTelemetry` (`dispatcher.ts:624`) builds `phaseLocks` from `session.failureCounts`/`lockedCalls` (`dispatcher.ts:643-653`) |

## Runtime evidence (`seed: "1"`)

From `probes/probe-observation.seed1.out`:

- Opening `get_observation` (`code: "OK"`) returned **7 deadline rows**, including `insurance:rma:dec10_cutoff`, `lease_rent:...`, `filing:...`, `lender:review:0` and `labour_filing:...`.
- Every deadline carried an `enablingTool`, and every enabling tool is registered (`enablingToolsRegistered[*].registered === true`).
- `get_observation` always includes `phaseLocks` (`hasPhaseLocks: true`, empty array while no lock is active) and `rounds` (`{used:0,left:10,max:10,phase:"morning"}`).
- After two identical failures and the third (locked) call, `get_observation` returned `phaseLocks: [{tool:"unlay_machine", failureCount:2, clearingPhase:"afternoon", expectedRecoveryTick:1}]` matching `sessionOperatorTelemetry(session).phaseLocks`.
- Direct call to `buildObservation(state)` (engine seam) returned `hasDeadlines: true`, `hasPhaseLocks: false`, `hasRounds: false`.

## What works

- Deadlines are concrete, state-backed, sorted and bounded, and every row names a registered enabling tool, so an agent can convert a deadline into an action.
- The lock state reaches the agent through `get_observation` after a strike sequence.

## What is broken or missing

- **Locks are not part of `buildObservation`** (finding **F4**). Any surface that projects `buildObservation` directly (`src/farmbench/runner/play.ts:176`, `src/farmbench/runner/delegation.ts:123`, `src/farmbench/validity/performance.ts:188`) has no lock visibility. The agent only sees `phaseLocks` after a dispatcher-decorated `get_observation` call.
- `get_observation` only exposes locks *after* the agent has already been locked; there is no proactive pre-lock signal until the `phaseLocks` array contains the tool with `failureCount` 1–2. That is acceptable (the array lists impending locks too), but it depends on the agent calling `get_observation`.

## Fixes

- Add an optional `phaseLocks` input to `ObservationOptions` and pass it from `buildObservation` (`observe.ts:5509`) so every observation surface is lock-aware; keep `withObservationRounds` as the dispatcher-side default. See [findings-and-fixes.md](findings-and-fixes.md) (F4).

## Evidence classes

- `docs-verified` for the `lat.md` claims; `source-verified` for callers; `runtime-probed` from `probes/probe-observation.seed1.out` and `probes/probe-locks.seed1.out`.
