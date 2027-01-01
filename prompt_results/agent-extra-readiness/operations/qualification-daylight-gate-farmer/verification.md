# Verification

Audit date: 2026-12-29. Re-derived from the current `src/` and `lat.md/` tree, plus fixed-seed `--seed 1` probes under `probes/`.

> Post-implementation commands and results are appended at the bottom under
> [Implementation verification (post-fix)](#implementation-verification-post-fix).
> The sections below record the original audit-time evidence.

## Evidence classes

| Class | Meaning |
|---|---|
| `source-verified` | Read the current file and traced the live caller chain to an observable effect. |
| `runtime-probed` | Executed a fixed-seed (`seed: "1"`) engine/dispatcher probe; output saved in `probes/*.out`. |
| `test-verified` | Ran focused existing test suites. |
| `docs-verified` | Checked the claim against the relevant `lat.md` document. |

## Runtime probes

| Probe | Command | Key observed result |
|---|---|---|
| Orientation | `bun prompt_results/agent-extra-readiness/operations/qualification-daylight-gate-farmer/probes/probe-orientation.seed1.ts` | `get_observation` exposes daylight/fieldHours per phase, owner fatigue, crew skill/fatigue/specialty/qualifiedOperations, and bound-order `operatorQualified`/`operatorFatigue`/`daylightLegal`. `get_action_capacity`, `manage_workforce status` and `get_work_orders` omit some of those fields. |
| Gates | `bun .../probes/probe-gates.seed1.ts` | Unqualified worker refused (`REGULATORY_BLOCK`); fatigue 90 refused (`OPERATOR_EXHAUSTED`); owner fatigue 90 leaves order queued; day 300 evening `fieldHours = 0` yet `activate_work_order` → `OK` / `active` with 0 progress through night; night dispatch without lights leaves order queued. |
| Queue selection | `bun .../probes/probe-queue.seed1.ts` | `selectNextQueuedOrder` returns priority head and the starvation winner; ineligible spray head stays queued while eligible till order binds; with two eligible orders the higher-priority head binds, tail stays queued. |
| Limits | `bun .../probes/probe-limits.seed1.ts` | Worker and owner at the 1.5x daily cap still bind a fresh queued order and work 5.497 more hours (17.497 total); active order pauses with `operator_exhausted` when fatigue reaches 90. |
| Year | `bun .../probes/probe-year.seed1.ts` | 1,460 scheduler ticks: 11 progress events, 11 qualified, 0 unqualified, 0 fatigued, 0 zero-field-hour; 12 bindings, 0 unqualified, 0 zero-field-hour; 3 completed; unqualified spray order queued all year. |

Exact output files:

- `probes/probe-orientation.seed1.ts` / `probes/probe-orientation.seed1.out`
- `probes/probe-gates.seed1.ts` / `probes/probe-gates.seed1.out`
- `probes/probe-queue.seed1.ts` / `probes/probe-queue.seed1.out`
- `probes/probe-limits.seed1.ts` / `probes/probe-limits.seed1.out`
- `probes/probe-year.seed1.ts` / `probes/probe-year.seed1.out`

## Focused tests

| Command | Result |
|---|---|
| `bun test tests/unit/workerfixes-fatigue-specialty.test.ts` | 10 pass, 0 fail |
| `bun test tests/unit/engine/queue-discipline.test.ts` | 12 pass, 0 fail |
| `bun test tests/unit/engine/capacity.test.ts` | pass (no failures reported) |
| `bun test tests/unit/engine/scheduler-cert-matrix.test.ts` | 11 pass, 2 fail (pre-existing CD-02 expectation drift) |
| `bun test tests/unit/entity-readiness/workers-machine-operator-specialty.test.ts` | 19 pass, 6 fail (same CD-02 drift) |
| `bun test tests/unit/engine/scheduler-gate.test.ts` | several pre-existing invariant-drift failures (e.g. sold-machine fixture) |

The pre-existing failures are recorded in Finding F4. They do not exercise the new probes and are not caused by this pass (the tree was not modified).

## Source anchors and live caller chains

| Symbol | File | Live caller chain / effect |
|---|---|---|
| `operatorQualifiedForOperation` | `src/farmbench/engine/scheduler/index.ts:275-405` | Active loop `index.ts:956`; queue dispatch `index.ts:1298,1311,1333,1373,1383`; night resume `1830,1932,1942,2273`; `activateOperationWorkOrder` (`tools/registry-work-order-activation.ts:536`); `resume_work_order` (`tools/registry/scheduler.ts:1374`); `delegate_work_order` (`tools/registry/delegation.ts:300`); observation gate view (`engine/observe-views.ts:3050`). |
| `createSchedulerSystem` | `src/farmbench/engine/scheduler/index.ts:2299` | Registered by `createStandardSystems` (`engine/systems.ts:240`); `endPhase` assembles the standard system set (`engine/facade.ts:344-352`); calls `runScheduler(..., capacity.fieldHours, ...)` at `index.ts:2547`. |
| `selectNextQueuedOrder` | `src/farmbench/engine/scheduler/work-orders.ts:1767-1790` | Single live caller in the dispatch loop `engine/scheduler/index.ts:1256`. |
| `phaseCapacity` | `src/farmbench/engine/scheduler/capacity.ts:470-518` | Called by `createSchedulerSystem` (`index.ts:2322`), `get_action_capacity` (`tools/registry/scheduler.ts:209`), `buildObservation` (`engine/observe-views.ts:7930`), activation (`tools/registry-work-order-activation.ts:1128`). |
| `daylightHoursForRunDay` | `src/farmbench/core/calendar.ts:167` | Used by `phaseCapacity` (`capacity.ts:498`) and observation date (`observe-alerts.ts:408`). |
| `nightLightsForState` | `src/farmbench/engine/scheduler/capacity.ts:338` | Used by `capacityResourcesForState` (`capacity.ts:413`) to decide whether night `fieldHours` is `windowHours` or `0`. |
| `workerAvailable` / `workerWithinDailyShiftCap` | `src/farmbench/engine/labor.ts:518,575` | Called by `operatorQualifiedForOperation` (`index.ts:306,308`); `workerAvailable` also filters `availableOperatorIds` (`index.ts:2027`). |
| `fatigueGainForHours` | `src/farmbench/engine/labor.ts:170` | `updateWorkerDay` (`labor.ts:192`), `dailyLaborCycle` (`labor-system.ts:177`), `task-assignments.ts:1130`. |
| `get_action_capacity` tool | `src/farmbench/tools/registry/scheduler.ts:194` | Returns capacity readout; omits daylight/fieldHours (probe). |
| `get_observation` tool | `src/farmbench/tools/registry/observe.ts:328` | Returns the enriched observation with capacity phases, crew and gate truth. |
| `get_work_orders` tool | `src/farmbench/tools/registry/observe.ts:507` | Returns raw persisted work orders (no gate-truth decoration). |

`lat.md` references checked (all resolved):

- `lat.md/scheduler.md#Scheduling loop`
- `lat.md/scheduler.md#Capacity`
- `lat.md/machinery-labor.md#Worker skill, authority, and standing rosters`
- `lat.md/environmental-systems.md#Worker safety`
- `lat.md/core-primitives.md#Calendar`
- `README.md`

## Zero-caller / dormant check

- `bun run scripts/check-helper-callers.ts` passed (`Helper-caller check passed (5 helper modules)`).
- All helpers referenced by the prompt's source-anchor list have a live production caller (see table).

## Limitations

- A full 365-day live dispatcher session was not run: a single dispatcher `end_phase` measured ~2.7 s, so 1,460 ticks would take roughly 65 minutes. The 365-day evidence is a 1,460-tick loop of the production `createSchedulerSystem` with the same capacity derivation (`probes/probe-year.seed1.ts`).
- The year probe injects fatigue to reach the exhaustion gate; the nightly fatigue simulation mirrors the 8-hour threshold from worked seam hours. It does not run the agronomy/market/livestock systems, so it verifies scheduler gate behavior, not final NAV settlement.
- The committed seed-1 reference artifact (`docs/reference/scripted-year-baseline.json`) is legacy and was not regenerated.

## What was not modified

No files under `src/`, `tests/`, catalogs, config or `lat.md/` were modified. Only this report folder and its `probes/` were written.


---

# Implementation verification (post-fix)

The commands below were run after implementing F1–F4. The pre-fix section above
is retained as the audit-time record.

## Focused tests run

| Command | Result |
|---|---|
| `bun test tests/unit/engine/qualification-daylight-gate.test.ts` | 10 pass, 0 fail |
| `bun test tests/unit/engine/scheduler-cert-matrix.test.ts` | 8 pass, 0 fail |
| `bun test tests/unit/entity-readiness/workers-machine-operator-specialty.test.ts` | 24 pass, 2 fail (MOS-03/MOS-04 `FROST_RISK` in `hire_contractor`, unrelated concurrent-tree change) |
| `bun test tests/unit/engine/queue-discipline.test.ts` | 13 pass, 0 fail |
| `bun test tests/unit/workerfixes-fatigue-specialty.test.ts` | 10 pass, 0 fail |
| `bun test tests/unit/engine/capacity.test.ts` | 5 pass, 0 fail |

## Probe run (fixed code, seed 1)

`bun prompt_results/agent-extra-readiness/operations/qualification-daylight-gate-farmer/probes/probe-fixes.seed1.ts`
(exit 0; output saved to `probes/probe-fixes.seed1.out`):

- `F1_activation`: `DAYLIGHT_WINDOW_CLOSED`
- `F1_active_pause`: `paused_weather` / `daylight_closed` / `operatorId: null`
- `F1_active_resume`: `active` / `W-owner` / 1 progress event
- `F2_worker_cap`: `qualified: false`, `dispatchStatus: queued`
- `F2_owner_cap`: `qualified: false`, `dispatchStatus: queued`
- `F3_capacity`: `daylightHours`/`fieldHours` present; `phases` = morning/afternoon/evening/night
- `F3_workforce_status`: `fatigue`, `spendLimitCents`, `certifications`, `qualifiedOperations` all present
- `F3_work_orders`: `operatorQualified`, `operatorFatigue`, `daylightLegal` all present

## Formatting / type surface

- `bunx biome check <touched source + test + probe files>` → exit 0 (0 errors, warnings only).

## Original audit probes re-run

The original fixed-seed probes are now blocked by unrelated contract changes in
the tree (not by the fixes here):

- `probe-limits.seed1.ts`: fails before scheduler assertions because the current
  `manage_workforce` schema rejects the probe's `role`/`workerId` hire args
  (`TypeError: state.labour.workers is undefined`).
- `probe-gates.seed1.ts`: fails at `queueWorkOrder` because the probe's order
  fixture no longer builds (same unrelated hire/state drift).
- `probe-orientation.seed1.ts`: runs but the hire step returns
  `UNKNOWN_WORKER` (schema drift).

Fresh post-fix evidence is therefore supplied by `probe-fixes.seed1.ts|out`
and the new regression test rather than by modifying the audit's old probes.

## Stale artifacts / comparability

- Tool-reference JSON under `docs/reference/tools/` may lag the updated
  descriptions/readout fields; not regenerated per constraints.
- `docs/reference/scripted-year-baseline.json` remains the legacy reference at
  pre-fix rules; not regenerated per constraints.
