# Findings and fixes

Re-derived from current source on 2026-12-29 for
`prompts/plan-prompt/equipment-41-skid-loader-forks.md`.
Method: source verification only (no runtime probe); every finding is
`source-verified`.

| Id | Severity | Finding | Exact fix (file / symbol) | Positive regression | Negative regression |
|---|---|---|---|---|---|
| F-SLF-01 | Critical | Construct condition gain is a flat `CONSTRUCT_CONDITION_GAIN_PCT = 10` independent of hours worked, attachment width/rating or job scope. One tiny pass yields 10% of the structure's full-condition basis, so the attachment is not what prices the work (EQ-C1). | `src/farmbench/engine/infrastructure-assets.ts#applyStructureConstruction` — price `conditionGain` from the booked work (hours/area × attachment `ratedLoadT`/`working_width_m` within published bounds), keeping a published cap and reporting the applied gain back in the work-order result. | A 2-hour, 2-job construct raises condition more than a 0.2-hour job; gain is proportional to work and state persists. | A 0.01-hour or unpriced job cannot claim the full 10-point gain; an unbound/incorrect attachment cannot claim the same gain. |
| F-SLF-02 | High | The loader suitability / overload / tip-hazard / misuse gate is unreachable from the public dispatcher: the closed `configure_machine` schema rejects `subTask`, `actualLoadT`, `misuseOverride` (additionalProperties: false), and `start_work_order` never stamps `subTask` or `actualLoadT` onto `effectData`. The Night `applyMachineWear` call passes no load either, so overload wear is always 0. | `src/farmbench/tools/registry/machinery-configure.ts` — declare `subTask`/`actualLoadT`/`misuseOverride` on the tool schema (or a hand-written schema). `src/farmbench/tools/registry-work-orders.ts#createOperationWorkOrder` — parse and stamp `subTask` and `actualLoadT` into the construct `effectData`. `src/farmbench/engine/machinery-system.ts#createMachinerySystem` — pass `loadT`/`ratedLoadT` into `applyMachineWear`. | A forks-scoped `lift` job with `actualLoadT: 1.4` is refused `LOADER_OVERLOAD`; a `grade` job on forks with `misuseOverride: true` charges `CONSTRUCT_MISUSE_HOURS_UPLIFT_PCT` and extra wear. | A `lift` job with `actualLoadT: 0.8` (within `ratedLoadT: 1.0`) is accepted; a `grade` job without override is refused `WRONG_ATTACHMENT` with `enablingTool: configure_machine`. |
| F-SLF-03 | Medium | `buildObservation` omits `engineHours`, `hoursUntilService`/service due, `attachmentId`/`configure` and a next enabling tool except when out-of-service or condition < 40. Attachment state and the service clock are visible only in `get_machinery_status`. | `src/farmbench/engine/observe-views.ts#projectInfrastructureView` — add `engineHours`, `hoursUntilService`, `attachmentId`, `configure`, and a precise `enablingTool` mapping (service-due → `schedule_maintenance`, grounded → `repair_machine`, laid up → `unlay_machine`, dry → `refuel`). | Observation for an owned forks shows its engine hours, service due, attached loader and the next enabling tool. | A machine with no attachment shows null, and a fresh machine with no service due shows a future hours-until-service with no false alert. |
| F-SLF-04 | Medium | `loaderFuelStamp` stamps a 70 L on-board tank on every `kind: 'loader'` machine, including `skid_loader_forks` whose catalog row has `fuel_capacity_l: null` and `fuel_l_per_hour: null`. The forks therefore enters the fuel/cold-start regime, can be refueled independently and exposes a phantom tank, while `fuelCapacityFor` reads the catalog and treats it as tankless. | `src/farmbench/tools/registry/machinery.ts#loaderFuelStamp` — only stamp the default tank when the catalog row is a self-propelled loader with no attachment role (or make `fuelCapacityFor` and acquisition share one catalog-derived authority). | An owned forks reports no tank, is not independently refuelable and takes no cold-start fuel risk; the loader's 70 L tank is the only fuel source. | A base skid loader still gets its 70 L tank and 5 L/h burn; refueling the loader still succeeds. |
| F-SLF-05 | Medium | `applyStructureConstruction` refuses a second construct application in the same crop year via `constructYearIndex`, and `applyFieldOperationCompletion` discards the `applied: false` result. A second completed construct order on the same structure completes silently with no condition change and no refusal code or notice. | `src/farmbench/engine/crop-operations.ts#applyFieldOperationCompletion` — when `applyStructureConstruction` returns `applied: false`, emit a coded notice/refusal (`CONSTRUCT_ALREADY_APPLIED_THIS_YEAR`, `enablingTool: 'end_day'`), or remove the year cap if repeat work is intended. | A second same-year construct order returns a specific coded refusal and does not silently complete. | A first construct order still applies `+10` and the same work-order id remains idempotent. |
| F-SLF-06 | Low | `get_machinery_status` publishes the catalog `fuel_l_per_hour` under the key `pumpRateLPerHour`, which names an irrigation pump rate and misdescribes the loader/equipment fuel burn. | `src/farmbench/tools/registry/machinery.ts#get_machinery_status` — rename/duplicate as `fuelBurnLPerHour` and keep `pumpRateLPerHour` for irrigation only, or document the alias. | The status payload names fuel burn for the loader/forks (5 L/h). | An irrigation pivot still reports its pump rate. |
| F-SLF-07 | Low | `skid_loader_forks`'s catalog `suitableConstructTasks` (`["lift","carry"]`) is not read by the construct gate; `ATTACHMENT_CONSTRUCT_SUITABILITY` in `application-constraints.ts` is a hard-coded parallel authority. | `src/farmbench/engine/application-constraints.ts#constructAttachmentGate` — read suitability from the catalog row (or validate the table against `equipment.json` at `parseEquipmentCatalog` time so drift fails load). | Changing the catalog row changes the gate; a loader/forks mismatch is refused from catalog truth. | The shipped catalog keeps the gate identical (`forks` = lift/carry; `bucket` = dig/lift/carry; `blade` = grade). |
| F-SLF-08 | Low | **Discrepancy with the implementation note.** The note says `COMMON-06` is resolved because `fallbackArgKeysFor` admits `recommendationId`. Current source: `fallbackArgKeysFor('buy_machine')` does include `recommendationId`, but `fallbackInputSchema` narrows it out via `mutationToolArgKeys`, so the exported closed schema omits it and `validateToolArgs` rejects `{ equipmentId, recommendationId }` with "must NOT have additional properties". | `src/farmbench/tools/registry.ts#mutationToolArgKeys` / `fallbackInputSchema` — include handler-read keys in the narrowed closed schema (or exempt `recommendationId` like the other buy_machine keys). | `buy_machine` with `recommendationId` validates, and the handler's recommendation check runs. | An unknown key is still rejected; a stale recommendation returns `STALE_ADVICE`. |

## Severity rationale

- Critical: core-loop economic/behavior distortion (`F-SLF-01`).
- High: advertised capability dead or unreachable (`F-SLF-02`).
- Medium: partial mechanic / hidden state / material friction
  (`F-SLF-03`, `F-SLF-04`, `F-SLF-05`).
- Low: localized schema/document/helper drift (`F-SLF-06`, `F-SLF-07`).

## Previously reported items checked

- `COMMON-06` — the implementation note says resolved via `fallbackArgKeysFor`, but
  the exported closed `buy_machine` schema still rejects `recommendationId`
  (`validateToolArgs` → additional property). Re-reported as `F-SLF-08`.
- `COMMON-08` — lay-up is not a silent Night no-op; `lay_up_machine` returns
  explicit codes and posts one 8,500¢ line.
- Invariants at effect/tick boundaries — `assertStateInvariants` runs on
  post-invoke state from `src/farmbench/runner/dispatcher.ts`.
- `F-EQ-02` — odometer runs unconditionally on every phase via
  `machinery-system.ts#applyMachineOdometer`.
- `FRK-01` — `requiredAttachmentId` / `attachmentKind` selectors reach the
  construct gate and are enforced; note the separate `subTask`/load gap in
  `F-SLF-02`.

## Runtime status

No fixed-seed dispatcher probe was executed for this pass. Each finding is a
source-level defect or an unreachable path; none is claimed to have been
observed in a live run.

## Implementation status (2026-01-02)

| Id | Status | Files changed | Test evidence |
|---|---|---|---|
| F-SLF-01 | IMPLEMENTED (already in tree; verified) | none this pass — `src/farmbench/engine/infrastructure-assets.ts#structureConstructConditionGainPct` + `#applyStructureConstruction`, `src/farmbench/engine/crop-operations.ts` acre pricing | `bun test tests/unit/entity-readiness/equipment-skid-loader-implementation.test.ts` — EQ-C1 positive/negative pass |
| F-SLF-02 | IMPLEMENTED (already in tree; verified) | none this pass — `src/farmbench/tools/registry/machinery-configure.ts`, `src/farmbench/tools/registry-work-orders.ts`, `src/farmbench/engine/machinery-system.ts` | schema probe: `configure_machine` exposes `subTask`/`actualLoadT`/`misuseOverride`; implementation test BLF-H1/BLF-02 pass |
| F-SLF-03 | IMPLEMENTED | `src/farmbench/engine/observe-views.ts#projectInfrastructureView` — added `attachmentId`, `configure`, shared `serviceHours`, and precise `enablingTool` (`repair_machine`, `schedule_maintenance`, `unlay_machine`, `refuel`) | forks test file F-SLF-03 positive/negative pass |
| F-SLF-04 | IMPLEMENTED | `src/farmbench/tools/registry/machinery.ts#loaderFuelStamp` — `skid_loader_forks` (catalog `fuel_capacity_l: null`, mounted attachment) no longer gets the default 70 L tank; bucket/base loader tank unchanged | forks test file F-SLF-04 positive/negative pass; `equipment-skid-loader-bucket.test.ts` SLB-L2 still passes |
| F-SLF-05 | IMPLEMENTED | `src/farmbench/engine/crop-operations.ts#applyFieldOperationCompletion` — emits coded `CONSTRUCT_ALREADY_APPLIED_THIS_YEAR` / `STRUCTURE_ALREADY_SOUND` notice (`enablingTool: 'end_day'`) when a construct is applied:false | forks test file F-SLF-05 positive/negative pass |
| F-SLF-06 | IMPLEMENTED | `src/farmbench/tools/registry/machinery.ts#get_machinery_status` — publishes `fuelBurnLPerHour`; `pumpRateLPerHour` only for `kind: 'irrigation'` | forks test file F-SLF-06 positive/negative pass |
| F-SLF-07 | IMPLEMENTED | `src/farmbench/engine/application-constraints.ts#constructAttachmentGate` now accepts catalog `suitableConstructTasks`; `src/farmbench/engine/machinery.ts#checkMachineConfigure`, `src/farmbench/tools/registry/machinery-configure.ts`, `src/farmbench/tools/registry-work-order-activation.ts`, `src/farmbench/engine/scheduler/machine-capability.ts` pass the catalog row through | forks test file F-SLF-07 positive/negative pass |
| F-SLF-08 | IMPLEMENTED | `src/farmbench/tools/input-schema-fallbacks.ts#handlerExtraArgKeysFor` exported and folded into `handlerArgSurfaceFor(..., {strict:true})`, so `mutationToolArgKeys` keeps `recommendationId` in the closed `buy_machine` schema | forks test file F-SLF-08 positive/negative pass; schema probe `buy_machine recommendationId=true` |

### Commands run

- `bun test tests/unit/entity-readiness/equipment-skid-loader-forks-implementation.test.ts` — 12 pass / 0 fail.
- `bun test tests/unit/entity-readiness/equipment-skid-loader-implementation.test.ts` — 23 pass / 0 fail.
- `bun test tests/unit/entity-readiness/equipment-skid-loader-bucket.test.ts` — 8 pass / 0 fail.
- `bun test tests/unit/entity-readiness/equipment-skid-loader.test.ts` — 41 pass / 3 fail (pre-existing/unrelated: `SL-002` repair_structure precondition x2 and `SL-007` used-unit resale basis; not touched by this report).
- `bun test tests/harvest-context.test.ts` — 5 pass / 1 fail (unrelated weed-charge ledger balance assertion, not touched by this report).

### Blockers

None for skid-loader-forks findings. Two unrelated pre-existing failures in
neighbouring test files are recorded above and not fixed here.
