# Stage 4 — Dispatcher execution

**Question:** does the canonical call reach `invokeTool` and mutate real farm
state?

## What the contract says

`lat.md/runner-internals.md` describes both direct and dispatcher calls running
through `invokeToolCore`, so one guard precedence applies. The dispatcher
(`src/farmbench/runner/dispatcher.ts`) is the sole tool boundary; the
perturbation helpers sit outside it and feed canonical `BatchCall` objects in.

## Live caller chain

1. `runProviderDay` (`src/farmbench/providers/session.ts`, line 1127) translates
   each raw call via `translatePerturbedCall`.
2. It calls `invokeBatch(session, canonicalCalls)` (line 1202), which invokes
   `invokeTool`.
3. `invokeTool` (`src/farmbench/runner/dispatcher.ts`, line 961) calls
   `invokeToolCore` (line 1124), which validates phase, arguments, round budget
   and tool availability, then dispatches into the tool registry and engine.
4. The session records `toolCalls: canonicalCalls.map(call => call.name)` in
   the transcript.

There is no perturbation code inside `invokeTool`/`invokeToolCore`. A renamed
call must arrive as a canonical tool name or the tool contract will reject it
as `UNKNOWN_TOOL`.

## What works (runtime-probed)

`probes/probe-01-roundtrip-provider-day.seed1.ts` drives a real provider-day
loop with a scripted adapter at seed `1`. Under `renamed`, the adapter emits
`_v2` names and the canonical dispatcher executes every call:

| Tool | Code | Data present |
|---|---|---|
| `order_input` | `PARTIAL_FILL` | input order accepted |
| `start_work_order` | `OK` | work order `WO-001` created |
| `get_field_status` | `OK` | field `F-001` status |
| `get_work_orders` | `OK` | work-order list contains `WO-001` |
| `get_observation` | `OK` | full observation |

State moved from boot hash `05f4e207cc50c37c…`, boot cash `10,000,000` to final
state hash `289a9b45862a7895…`, cash `9,859,266`, NAV `22,051,821`, work-order
count `1`. The same sequence under `baseline` produced the same values. This is
real state mutation, not a no-op or notice-only result.

## What is broken

### M1 — successful transcript entries drop `toolCallTranslations`

As detailed under stage 3, `src/farmbench/providers/session.ts` computes the
alias→canonical pairs but only writes them in the batch-error transcript
entry (lines 1254–1272). The successful entry (lines 1300–1330) omits them.

Observed in `probes/probe-01-roundtrip-provider-day.seed1.out`: for `renamed`,
`emittedCalls` contains `*_v2`, but `toolCallTranslations` is `[]`.

**Fix:** include the field in the success entry.

### H2 — the public `run` CLI's deterministic drivers cannot exercise this path

The requested audit command is
`run --seed 1 --perturbation <baseline|renamed>`. In
`src/farmbench/cli/commands/run.ts#runRunCommand`:

- `noop_loop` (default) calls `runDispatcherNoopYears` with the perturbation
  option, but that function (`src/farmbench/runner/dispatcher-scripted.ts#runDispatcherNoopYears`)
  only stamps `runConfig` provenance and repeatedly calls `end_phase`/`end_day`.
  No prompt is built, no provider call exists, and no call is translated.
- `scripted_farm_year` calls `runScriptedFarmYears` with an options object that
  omits perturbation entirely (lines 318–329). `ScriptedRunOptions`
  (`src/farmbench/runner/scripted.ts`, lines 147–160) has no perturbation field.
- Only `--driver ai` forwards `--perturbation` to `runSeasonCli`, which then
  reaches `runProviderDay` through `orchestrateSeason`/`executeAttempt`.

So the "run twice at `--seed 1` and compare" workflow from the prompt cannot be
performed with the deterministic CLI drivers. It requires a custom probe (as
done here) or a live `--driver ai` season.

**Fix:** thread `perturbation` into `ScriptedRunOptions` /
`runScriptedFarmYears` and install a deterministic scripted provider driver
that emits the perturbed call names; or add a dedicated round-trip probe CLI
that runs both profiles and compares canonical hashes.

## What is missing for an AI agent

The dispatch contract is sound: translated calls reach the same guard and state
machine. What is missing is a public way to run the comparison and an audit
record that shows the translation occurred.

## Verdict for this stage

**Pass for reachability and state mutation; FAIL for the public CLI path (H2)
and translation evidence (M1).**
