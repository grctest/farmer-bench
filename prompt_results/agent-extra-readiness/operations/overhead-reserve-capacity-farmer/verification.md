# Verification — overhead reserve / capacity farmer

Audit date: 2026-12-29. Seed: `1` for every runtime probe. Fixes applied and
re-verified: 2026-12-31 on the current workspace checkout.

## Evidence classes

| Class | What it means here |
|---|---|
| `docs-verified` | claim checked against `lat.md/scheduler.md`, `lat.md/machinery-labor.md`, `README.md` |
| `source-verified` | symbol read in `src/`, live caller chain traced |
| `runtime-probed` | fixed-seed `--seed 1` TypeScript probe in `probes/`, output in `.out` |
| `test-verified` | existing unit test run and observed pass |
| `reference-artifact` | committed artifact read, not re-derived |

## Probes run

All from `prompt_results/agent-extra-readiness/operations/overhead-reserve-capacity-farmer/probes/`:

```
bun probe-01-orientation-and-reserve.seed1.ts        # orientation + reserve per phase
bun probe-02-overload-and-net.seed1.ts               # overload queue + bound-operator seam
bun probe-03-truck-slots.seed1.ts                    # truck slot bound vs reported trucks
bun probe-04-capacity-pressure-days.seed1.ts         # 5-day dispatcher capacity pressure
bun probe-05-schedulable-helper-vs-dispatch.seed1.ts # dead helper vs live dispatch
bun probe-06-defaults-override.seed1.ts              # DEFAULT_CAPACITY_RESOURCES override
bun probe-07-postfix-surface.seed1.ts                # post-fix tool surface (F1/F2/F4/F5)
```

Outputs are committed next to each script as `*.seed1.out` (audit-time) and
`*.postfix.seed1.out` (post-fix) where applicable.

## Real source anchors (all resolve)

- `src/farmbench/engine/scheduler/capacity.ts#overheadReserveHoursForState`
- `src/farmbench/engine/scheduler/capacity.ts#availableCrewHours`
- `src/farmbench/engine/scheduler/capacity.ts#schedulableCrewSlots`
- `src/farmbench/engine/scheduler/capacity.ts#DEFAULT_CAPACITY_RESOURCES`
- `src/farmbench/engine/scheduler/capacity.ts#capacityResourcesForState`
- `src/farmbench/engine/scheduler/capacity.ts#phaseCapacity`
- `src/farmbench/engine/scheduler/capacity.ts#resolveOverheadReserveHours`
- `src/farmbench/engine/scheduler/capacity.ts#crewSlotsAfterReserves`
- `src/farmbench/engine/scheduler/capacity.ts#availableSlotsFor`
- `src/farmbench/engine/scheduler/capacity.ts#capacityTruthView`
- `src/farmbench/engine/scheduler/index.ts#createSchedulerSystem`
- `src/farmbench/engine/scheduler/index.ts#runScheduler`
- `src/farmbench/engine/scheduler/index.ts#boundTruckSlots`
- `src/farmbench/tools/registry/scheduler.ts#schedulerToolEntries` (`get_action_capacity`)
- `src/farmbench/tools/registry-work-order-activation.ts#activateOperationWorkOrder`
- `src/farmbench/engine/observe-views.ts` capacity slice (`truckSlotsBound`, `truckSlotsFree`)
- `src/farmbench/engine/herd-work.ts#herdWorkPhaseHours`

## Live-caller results

| Symbol | Live caller(s) | Verdict |
|---|---|---|
| `overheadReserveHoursForState` | `resolveOverheadReserveHours`, `capacityWithChoreReserve`, `get_action_capacity` (`overheadReserveHoursPerDay`), `observe-views` | live |
| `availableCrewHours` | `crewHoursAfterReserves` → `crewSlotsAfterReserves`; `herdWorkPhaseHours` → `herdWorkCompletionGate` | live |
| `schedulableCrewSlots` | re-exported through `public/engine*.ts`; still no live `src/` caller, but now matches the live `availableCrewHours` budget | fixed (F3) — consistent wrapper, kept for callers/tests |
| `DEFAULT_CAPACITY_RESOURCES` | `createSession`, `runScheduler`, `get_action_capacity`, `activateOperationWorkOrder`, `herdWorkPhaseHours` (all overridden by state) | live fallback |
| `capacityTruthView` | `capacityWithChoreReserve`, `get_action_capacity` (`governingConstraints` readout) and `dispatchSlots` now published by `get_action_capacity` | surfaced (F4) |

## Post-fix verification (2026-12-31)

- `get_action_capacity` (`src/farmbench/tools/registry/scheduler.ts`)
  publishes `schedulableCrew` / `schedulableBindableCrew` net of
  `boundOperators`, `truckSlots` / `truckSlotsBound` / `truckSlotsFree`,
  `dispatchSlots`, and `phaseCrewHours` (F1, F2, F4, F5).
- `schedulableCrewSlots` (`src/farmbench/engine/scheduler/capacity.ts`) now
  wraps the live `availableCrewHours` budget; `lat.md/scheduler.md#Capacity`
  names `crewSlotsAfterReserves` as the dispatch authority (F3).

Fresh probe evidence (single seed `1`):

```
probes/probe-01-orientation-and-reserve.postfix.seed1.out  # matches fresh re-run
probes/probe-02-overload-and-net.postfix.seed1.out        # schedulableCrew 0 after bind
probes/probe-03-truck-slots.postfix.seed1.out             # truckSlots 1/1/0
probes/probe-05-schedulable-helper-vs-dispatch.postfix.seed1.out # helper 3 == dispatch 3
probes/probe-07-postfix-surface.seed1.out                 # fresh + afterBind + truckBound + helper
```

Regression test:

```
bun test tests/unit/engine/overhead-reserve-capacity-regression.test.ts
  -> 6 pass, 0 fail
bun test tests/unit/engine/chore-capacity-bypass-regression.test.ts
  -> 9 pass, 0 fail  (includes F3 schedulableCrewSlots magnitude tests)
bunx biome check src/farmbench/tools/registry/scheduler.ts \
  src/farmbench/engine/scheduler/capacity.ts \
  tests/unit/engine/overhead-reserve-capacity-regression.test.ts
  -> exit 0 (3 pre-existing noShadow warnings on unrelated lines)
```

## Test verification

```
bun test tests/unit/engine/p2-capacity-night-controls.test.ts -t "capacity"
  -> 5 pass, 0 fail  (capacity single-source: truck slots, reserve default,
     dispatch slot cap, all-hours-reserve stop, backup load)
bun test tests/unit/engine/task-assignments.test.ts
  -> passes (schedulableCrewSlots arithmetic)
```

A broader run of `p2-capacity-night-controls.test.ts` + `task-assignments.test.ts`
reported 32 pass / 4 fail in unrelated areas (resume TTL, Night 3-strike lock,
automation powerKw backup). Those failures pre-date and do not touch the
capacity code under audit; they are noted for completeness.

## Limitations

- A full 365-day `--seed 1` dispatcher season was attempted via
  `runScriptedFarmYears` and aborted after several minutes without finishing;
  simulated days cost roughly 0.2–10 s each depending on the day's tool
  traffic. Year-scale evidence is therefore the fixed-seed 5-day dispatcher
  probe (`probe-04`), the engine probes, and the committed reference artifact
  `docs/reference/scripted-year-baseline.json` (seed 1: `harvestedCropLots: 0`,
  `profitCents: -23045970`).
- No live model provider was invoked.
- The fix touched only `src/farmbench/tools/registry/scheduler.ts`,
  `src/farmbench/engine/scheduler/capacity.ts`, `lat.md/scheduler.md`, the new
  regression test and this report folder. No catalog, config or golden/
  reference artifacts were regenerated, so comparability with the committed
  `docs/reference/scripted-year-baseline.json` is unaffected.
- Re-running `probe-06-defaults-override` on the current tree yields
  `emptyFleetWithBase.machines = 0` (was `4` at audit time): live state no
  longer falls back to the base count for an empty fleet. This is unrelated to
  F1–F5 and does not change the "live state overrides defaults" conclusion.