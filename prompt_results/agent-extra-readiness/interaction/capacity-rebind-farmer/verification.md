# Verification

Re-derived on 2026-12-29 from the current tree.

## Documents read

Design intent was taken only from the non-test `lat.md` docs and the root `README.md`. Key sections:

- `lat.md/scheduler.md#Capacity` (line 43) — resource derivation, `DEFAULT_CAPACITY_RESOURCES`, `phaseCapacity`, reserve floor, hand-pick rates.
- `lat.md/machinery-labor.md#Contractor capacity` (line 77) and `#Worker skill, authority, and standing rosters` (line 95) — purchased/hired capacity and qualification gates.
- `lat.md/scheduler.md#Scheduling loop` (line 57) and `#Carry-over and resume` (line 65) — per-tick derivation, dispatch and pause/resume.
- `lat.md/scheduler.md#Crew capacity caveat` (line 98) — the claim that hiring or buying kit raises binding capacity and that crop-work tools bind or queue rather than charging a `proposed` order.
- `lat.md/scheduler.md#Economy, information and capacity` (line 168) — single-sourced fleet/payroll capacity.

No `plans/`, `deferred/`, `lat.md/tests/**` or `lat.md/.cache/**` files were used as design authority.

## Source anchors verified

All file/symbol anchors named by the prompt resolve in the current tree:

| Anchor | Result |
|---|---|
| `src/farmbench/engine/scheduler/capacity.ts#capacityResourcesForState` | present (line 350) |
| `src/farmbench/engine/scheduler/capacity.ts#phaseCapacity` | present (line 470) |
| `src/farmbench/engine/scheduler/capacity.ts#DEFAULT_CAPACITY_RESOURCES` | present (line 88) |
| `src/farmbench/engine/scheduler/capacity.ts#capacityTruthView` | present (line 1052) |
| `src/farmbench/engine/scheduler/capacity.ts#governingConstraintForWorkOrder` | present (line 981) |
| `src/farmbench/engine/observe.ts#buildObservation` | present (line 5509) |
| `src/farmbench/tools/input-schema-fallbacks.ts` | present; `activate_work_order` allows `attachmentId` but not `attachment_id` |
| `src/farmbench/tools/registry/scheduler.ts#get_action_capacity` | present (line 194) |

Live callers were traced with `rg`:

- `capacityResourcesForState`: `scheduler/index.ts` (`createSchedulerSystem`, `runScheduler`), `tools/registry/scheduler.ts` (`get_action_capacity`), `tools/registry-work-orders.ts`, `tools/registry-work-order-zones.ts`, `tools/registry-work-order-activation.ts`, `engine/herd-work.ts`, `engine/observe-views.ts`, `runner/dispatcher.ts`, `engine/systems.ts` (via the scheduler factory).
- `phaseCapacity`: `scheduler/index.ts`, `tools/registry/scheduler.ts`, `tools/registry/animal-care.ts`, `engine/observe-views.ts`, `runner/dispatcher.ts` (`createSession` validation).
- `capacityTruthView`: one caller — `capacityWithChoreReserve` (`capacity.ts:814`) — which reads only `choreReserveHours`. No tool, observation slice, UI or API barrel exposes `governingConstraint`.
- Default resources: only ever passed as the `base` argument of `capacityResourcesForState` or as a `createSession`/`createStandardSystems` default; the function overwrites `crew`, `machines` (when a fleet exists), and `trucks` from live state.

## Probes executed

All probes use the deterministic `--seed 1` run (`createRun({ seed: '1' })`) and only the public dispatcher surface (`createSession` / `invokeTool`). No model provider is invoked.

| Probe | Command | What it establishes |
|---|---|---|
| 01 | `bun prompt_results/agent-extra-readiness/interaction/capacity-rebind-farmer/probes/probe-01-capacity-orientation.seed1.ts` | Live capacity readouts, base fallback, hire/implement/tractor effects, observation vs `get_action_capacity` yard-only drift |
| 02 | `bun prompt_results/agent-extra-readiness/interaction/capacity-rebind-farmer/probes/probe-02-dispatch-rebind.seed1.ts` | Same-window dispatch comparison: baseline 1, buy-only 1, hire+specialty+cert+PPE+buy 2; activation refusal chain for a bare hire |
| 03 | `bun prompt_results/agent-extra-readiness/interaction/capacity-rebind-farmer/probes/probe-03-phase-recompute.seed1.ts` | Capacity recomputed at every phase transition; role of the day-1 winter lay-up on the next morning |
| 04 | `bun prompt_results/agent-extra-readiness/interaction/capacity-rebind-farmer/probes/probe-04-surface-gaps.seed1.ts` | `get_action_capacity` has no binding-constraint field; `proposed` order is not dispatched by a tick; snake-case attachment arg rejected |

Outputs are saved next to each script as `.seed1.out`.

## Year-scale evidence and limitation

A live 365-day dispatcher year is impractical in this environment (the benchmark's own tick bench notes ~10 s+ per simulated day under the detailed grid; 365 days exceeds the audit budget). **Per the task instruction, year-scale evidence is taken from the committed seed-1 reference artifact instead:**

- `docs/reference/scripted-year-baseline.json` — `driver: scripted_farm_year`, `days: 365`, `years: 1`, attempt seed `1`: `outcome: completed`, `openingNavCents: 35110638`, `terminalNavCents: 12064668`, `profitCents: -23045970`, `profitable: false`, `harvestedCropLots: 0`, `finalHash: 362bcd64b31672354e15986e0eb9c3175c85822699d9b6d0037e6da815df8c8b`.

Two limits apply to this evidence:

1. The scripted reference driver never calls `hire_worker`, `buy_machine`, `lease_machine`, or `get_action_capacity` (`rg` over `src/farmbench/runner/` finds no capacity purchase or capacity read). It therefore cannot show that a capacity purchase rebinds slots over a year.
2. The seed-1 artifact reports negative profit and zero harvested crop lots, so it also cannot corroborate a profitable 365-day farm.

The 365-day capacity-rebind guarantee therefore remains **not verified at year scale** in this pass; the pass/fail conclusions above rest on the live per-tick source trace and the same-window seed-1 probes.

## Post-implementation verification (2026-12-31)

The original audit commands and outputs above are preserved. After implementing the fixes in [findings-and-fixes.md](findings-and-fixes.md), the following targeted checks were run:

| Command | Result |
|---|---|
| `bun prompt_results/agent-extra-readiness/interaction/capacity-rebind-farmer/probes/probe-04-surface-gaps.seed1.ts` | `hasBindingConstraint: true`; `activate_work_order` with snake-case `attachment_id` returns `OK`; proposed order still requires `activate_work_order` (now named in the response as `enablingTool`) |
| `bun prompt_results/agent-extra-readiness/interaction/capacity-rebind-farmer/probes/probe-01-capacity-orientation.seed1.ts` | After buying yard-only `skid_loader_bucket`, action `machines` = 11 and observation `machineSlots` = 11 (drift fixed) |
| `bun test tests/unit/agent-extra-capacity-rebind-farmer.test.ts` | 5 pass, 0 fail: observation/action catalog parity; `bindingConstraint`, `powerUnitSlots`, `qualifiedCrewByOperation`, `layUpWindow`; hire readiness gates; `start_work_order` enablingTool + snake-case attachment; reduced-horizon capacity expansion with 1 vs 2 progressed orders and cash settlement |
| `bun test tests/scheduler-capacity.test.ts` | 6 pass, 0 fail |
| `bunx biome check src/farmbench/engine/scheduler/capacity.ts src/farmbench/engine/observe-views.ts src/farmbench/engine/observe.ts src/farmbench/tools/registry/scheduler.ts src/farmbench/tools/registry/labor.ts tests/unit/agent-extra-capacity-rebind-farmer.test.ts` | 0 errors; 7 pre-existing warnings |
| `lat check` | No new errors from edited `lat.md/scheduler.md` capacity sections (repo-wide output has 273 pre-existing errors from unrelated test/lat entries) |
| Inline seed-1 `bun -e` check on day transitions | `layUpWindow.freezing: false` day 1 with `daysUntilFreeze: 275`, `freezeWindowStartDay: 276`, `laidUpMachines: 0`; machines remain 10 through day 2 on seed 1 |

The reduced-horizon capacity-expansion regression test is the deterministic evidence added for F-09. The 365-day golden/reference artifacts were intentionally not regenerated; the full-year artifact remains the original unchanged reference.
