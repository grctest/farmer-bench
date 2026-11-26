# Stage 9 — Field-worker duties and interactions with crops, herds, machines and stakeholders

**Stage verdict: Not functional for worker-bound crop/soil effects.** Crop work orders, irrigation and `soil_test` do reach real state, but they are direct/owner-or-machine actions, not field-worker hours. `assign_task` chores (`scouting_transect`, `harvest_support`, `spray_guard`, `fence_patrol`) write task and worker state only; they do not update `field.scoutingHistory`, soil moisture, crop stand or inventory. Finding `FW-04` (High); latency handling is sound.

## Gate results

| Gate | Result | Basis |
|---|---|---|
| Exposed | PASS | `soil_test`, `scout_field`, `irrigate_field`, work-order tools registered once; schemas expose field/zone/sampling args (source-verified) |
| Reachable | PASS | Field ids validated; work orders bind operator/machine or queue with enabling tool (source-verified) |
| Executed | PASS for direct actions; FAIL for worker chores | Direct tools mutate field state; chores do not (source-verified) |
| Effective | FAIL | No worker-bound path changes crop/soil state (source-verified) |
| Observable + recoverable | PASS | `get_field_status` shows soil tests as pending/complete with `availableAt` (source-verified) |
| Settled + durable | PASS | Lab fee, scouting fee and work-order costs post once (source-verified) |
| Repeatable + economical | PARTIAL | Soil-test latency works; worker duty loop has no production effect (source-verified) |

## Evidence matrix

| Material claim | Source symbol (file:line) | Evidence class |
|---|---|---|
| `assign_task` writes task/audit/worker deltas only | `src/farmbench/tools/registry/labor.ts:821-1048` | source-verified |
| `soil_test` is a standalone direct action, no worker binding | `src/farmbench/tools/registry/field-work.ts:631-819` | source-verified |
| Soil test persists with `availableAt` 1–3 business days | `src/farmbench/engine/soil-test.ts:307-340`, `:343-427` | source-verified |
| Result gate enforced at read time | `src/farmbench/engine/soil-test.ts:429-438`; `src/farmbench/tools/registry/observe.ts:806-924` | source-verified |
| No night-pass resolver for soil tests (date gate only) | `src/farmbench/engine/soil-test.ts#soilTestResultAvailable` callers listed; no resolver in `src/farmbench/engine/labor-system.ts` | source-verified |
| `scout_field` is direct, charges cash + owner hours, appends field scouting history | `src/farmbench/tools/registry/field-work.ts:388-627`; `src/farmbench/engine/scouting.ts:237-280` | source-verified |
| `scouting_transect` chore has no scouting-record effect | `src/farmbench/engine/task-assignments.ts:40-127`; `src/farmbench/tools/registry/labor.ts:886-944` | source-verified |
| Crop work-order completion settles crop/soil state | `src/farmbench/engine/crop-completion.ts#applyCropWorkOrderCompletion`; `src/farmbench/engine/crop-operations.ts#applyFieldOperationCompletion` | source-verified |
| Irrigation changes soil water through water-rights gate | `src/farmbench/engine/water-rights.ts#checkIrrigationFeasibility`; `src/farmbench/engine/soil.ts#updateSoilWithFlux` | source-verified |
| Design expects worker scouting/soil test/harvest support to reach state | `plan-prompt/workers-04-field-worker.md:61`; `lat.md/precision-agronomy.md:7-17` | committed-artifact |

## Full trace

- **Public tool / action + exact schema.** `soil_test` (domain `field_work`, action `soil_test`, phase `*`) at `src/farmbench/tools/registry/field-work.ts:631-640`, generated schema admits `fieldId`/`field_id`, `zoneId`/`zone_id`, `samplingMode`/`sampling_mode`; `scout_field` at `:388-390`; `assign_task` at `src/farmbench/tools/registry/labor.ts:728-736`.
- **Registration / availability predicate.** Each registered once; uniqueness asserted at `src/farmbench/tools/registry.ts:431-441`; `assign_task` requires an employed worker (`src/farmbench/tools/registry/labor.ts:732-734`); `soil_test` has no state predicate (field id validated in handler).
- **Handler.** `soil_test.invoke` at `src/farmbench/tools/registry/field-work.ts:640-819`; `scout_field.invoke` at `:388-627`; work-order activation at `src/farmbench/tools/registry-work-order-activation.ts:185-244`.
- **Engine mutation.** `createSoilTestRecord` writes field-level `soilTests` (`src/farmbench/engine/soil-test.ts:343-427`, stored at `src/farmbench/tools/registry/field-work.ts:772-794`); `appendScoutingRecord` writes `field.scoutingHistory` (`src/farmbench/engine/scouting.ts:262-280`); `applyCropWorkOrderCompletion` mutates `cropStand`/soil; no equivalent from `assign_task`.
- **Scheduler / Night caller.** Work orders progress via `src/farmbench/engine/scheduler/index.ts#runScheduler` and settle on completion; no Night pass resolves soil tests — availability is computed from `availableAt` at read (`src/farmbench/engine/soil-test.ts:429-438`); Night domain passes at `src/farmbench/engine/labor-system.ts:583-614` do not touch `soilTests`.
- **Persisted state + invariants.** `FieldState.soilTests` validated for id uniqueness, composite counts, cost and turnaround date at `src/farmbench/engine/state/invariants.ts:325-...`; `assertSoilTestRecord` at `src/farmbench/engine/soil-test.ts:577-687`; soil-test state survives year boundaries via `yearIndex`.
- **Observation / alert.** `get_field_status` returns `status: 'pending'|'complete'`, `availableAt`, `ageDays`, and withholds analytes until available (`src/farmbench/tools/registry/observe.ts:838-924`); `get_field_status` fertilizer recommendation exposes `nitrateCredit` when available (`:644-725`).
- **Ledger / NAV settlement.** Soil test costs $15/composite to `professional_fees`/`cash` (`src/farmbench/tools/registry/field-work.ts:727-743`); scouting fee at `src/farmbench/tools/registry/field-work.ts`/`src/farmbench/engine/scouting.ts:33-50`; crop settlement into graded lots and NAV through inventory (committed-artifact `lat.md/crop-operations.md:13-17`).
- **Exact source symbols.** `soil_test.invoke`, `createSoilTestRecord`, `soilTestResultAvailable`, `addSoilTestBusinessDays`, `scout_field.invoke`, `appendScoutingRecord`, `assign_task.invoke`, `planChore`, `applyCropWorkOrderCompletion`, `capacityResourcesForState`.
- **Evidence class.** All **source-verified** except the design line (**committed-artifact**). No runtime probe.

## Consequence

The `soil_test` latency is genuine and observable: an agent sees a pending result with the exact maturity day and cannot read analytes early. But no field worker performs that test — it is a paid lab action. Scouting that changes crop observations is likewise owner-bound, while the worker-bound `scouting_transect` is a bookkeeping task. The field worker never directly changes crop or soil state. See `FW-04`.
