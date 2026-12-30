# Findings and fixes — loaders and attachments

Re-derived on 2026-12-28 from the current tree for
`prompts/consequences/equipment/09-loaders-and-attachments.md`.

Method: static source verification (`source-verified` only). Runtime was not re-probed.

## Resolved since prior audit

Prior reports in this folder (and the four entity-readiness reports under
`prompt_results/entity-readiness/equipment/skid-loader*`) raised only “symbol present but
not exported” items. Re-checked against the current tree:

| Prior item | Current evidence | Status |
|---|---|---|
| `src/farmbench/catalog/equipment.ts#suitableConstructTasks` not exported | `suitableConstructTasks` is an optional `MachineSchema` property (data field), not a function; it is read via `MachineSchema` parsing and the catalog rows. No export is required. | **Resolved / not a defect** |
| `src/farmbench/engine/machinery-system.ts#rollMachineFireIgnition` not exported | Internal function with a live caller at `createMachinerySystem` (`src/farmbench/engine/machinery-system.ts` night fire pass). Export not required; **no caller gap**. | **Resolved / not a defect** |
| `...machinery-system.ts#runScheduledMaintenance` not exported | Internal function called from `createMachinerySystem` night branch (`if (next.clock.phase === 'night') next = runScheduledMaintenance(next)`). | **Resolved / not a defect** |
| `...machinery-system.ts#applyMachineLayUp` not exported | Internal function called from `createMachinerySystem` night branch. | **Resolved / not a defect** |
| `...machinery-system.ts#applyMachineOdometer` not exported | Internal function called from `createMachinerySystem` every phase. | **Resolved / not a defect** |
| `...machinery-logistics.ts#lay_up_machine` “not exported” | `lay_up_machine` is a registered tool name (not an exported TS symbol); present at `src/farmbench/tools/registry/machinery-logistics.ts`. | **Resolved / not a defect** |

No prior gap is still open in the same form. The findings below are new (or newly
evidenced) in this pass.

## Findings

### Critical

None found in the source-only pass. (Runtime could still expose a blocker; see caveats.)

### High

| Id | Severity | Finding | Fix |
|---|---|---|---|
| F-01 | High | **Public construct orders never carry `subTask` or `actualLoadT`, so the loader construct gate is dead on the live path.** `createOperationWorkOrder` builds `constructEffect` for `structureId`/`assetId` without `subTask` and never reads `actualLoadT`; the `start_work_order` schema has neither key. `machineCapabilityVerdict` only runs `constructAttachmentGate` + `loaderOverloadWearUpliftPct` + `loaderTipHazardPct` + `loaderOperatorSafetyGate` when `constructEffect.subTask !== undefined`. Only `configure_machine` accepts `subTask`/`actualLoadT` and its refusal is transient. **Regression pair:** negative — a `construct` order with a blade for `dig` (or forks for `grade`) succeeds; positive — a `configure_machine` call with the same `subTask` refuses `WRONG_ATTACHMENT`. | In `src/farmbench/tools/registry-work-orders.ts#createOperationWorkOrder`, accept `subTask` (validated against `CONSTRUCT_SUB_TASKS`) and `actualLoadT` and persist them on `constructEffect`; add them to `start_work_order`'s schema (`src/farmbench/tools/registry/scheduler.ts` / `registry/inputs.ts`). In `machineCapabilityVerdict`, pass the persisted `subTask`/`actualLoadT` and `ratedLoadT`. Add paired tests (see regression table). |
| F-02 | High | **No worker can ever hold `loader_operation`, so the loader operator-safety gate is unsatisfiable.** `machineCapabilityVerdict` and `loaderOperatorSafetyGate` require `worker.certifications` to include `loader_operation`, but `CERT_EXAM_IDS` (`src/farmbench/engine/workforce.ts`) and `SAFETY_CERTIFICATIONS` (`src/farmbench/engine/safety.ts`) omit it and no scenario seeds it. Once F-01 is fixed, every hired operator would be refused `LOADER_TRAINING_REQUIRED`. **Regression pair:** positive — certify a hand in `loader_operation` through the paid exam, then dispatch a subTask construct job; negative — an uncertified hand is refused with `LOADER_TRAINING_REQUIRED`. | Add `loader_operation` to `CERT_EXAM_IDS` (and the certification catalogue) or map `equipment_training` to loader eligibility in `loaderOperatorSafetyGate` and `machineCapabilityVerdict`. |
| F-03 | High | **Tip/rollover hazard and loader incidents have no live execution.** `loaderTipHazardPct` is only copied into verdict/refusal `data`; `loaderHazardFires`, `recordLoaderViolation`, `loaderLiabilityCents`, `LOADER_INCIDENT_FATIGUE_GAIN`, `LOADER_INCIDENT_INJURY_DAYS` and `loaderReturnToService` have **zero callers**. No worker injury, fatigue, violation or liability can persist from loader work. **Regression pair:** negative — a seeded overloaded construct job never injures the operator or records a compliance violation; positive — a fired hazard books `LOADER_INCIDENT_FATIGUE_GAIN`/`LOADER_INCIDENT_INJURY_DAYS` and a `loader_tip` violation. | Wire `loaderHazardFires` into construct completion/settlement in `machinery-system.ts`, seeded from the run seed; on fire, apply the incident to the worker (`fatigueGainForHours`, injury days) and call `recordLoaderViolation` (after fixing its zero-caller state) plus a `SAFETY_INCIDENT` notice; add tests. |
| F-04 | High | **Purchased attachments receive phantom 70 L tanks.** `src/farmbench/tools/registry/machinery.ts#loaderFuelStamp` keys on `equipment.kind === 'loader'`, and bucket/blade/forks have `kind: "loader"` with `fuel_capacity_l: null`. Every attachment is stamped `{fuelCapacityL:70, fuelTankL:70, winterDiesel:false}`, defeating the `refuel` `POWER_UNIT_REQUIRED` guard (`machine.fuelCapacityL` is defined) and creating independent refuellable tanks. **Regression pair:** positive — buying `skid_loader_bucket` leaves `fuelTankL === undefined` and `refuel` refuses `POWER_UNIT_REQUIRED`; negative — current purchase stamps a tank. | In `loaderFuelStamp`, require `equipment.fuel_capacity_l` to be a positive number (or `equipment.id === 'skid_loader'` / `fuel_l_per_hour > 0`) before stamping; never stamp when the catalog tank is null. |
| F-05 | High | **`construct_infrastructure` work orders never settle their condition gain at completion.** `applyFieldOperationCompletion` (`src/farmbench/engine/crop-operations.ts`) returns `state` unchanged unless `effectData.kind === 'construct_structure'`. `applyInfrastructureConstruction` is only reachable through the optional `repair_infrastructure_asset(assetId, work_order_id)` call. A completed ditch/culvert/lane/entrance/fence construct order therefore consumes loader fuel/wear/labour with no condition change and no notice; the defect persists. **Regression pair:** positive — completing a construct order on a `ditch` raises `conditionPct` by 10 once; negative — currently unchanged. | In `applyFieldOperationCompletion`, add a `construct_infrastructure` branch calling `applyInfrastructureConstruction(state, {assetId, workOrderId: order.id, machineId: order.lastMachineId ?? order.machineId, clock: completedClock})`. Keep `repair_infrastructure_asset` idempotent via `lastConstructWorkOrderId`. |

### Medium

| Id | Severity | Finding | Fix |
|---|---|---|---|
| F-06 | Medium | **No opening loader instances.** `starting_fleet` in `equipment.json` has 10 machines and none is `skid_loader`/bucket/blade/forks. The prompt premise “opening instances share `machineId` and `equipmentId`” is false; every loader scenario requires a purchase/lease first. | Either add the loader and one attachment (e.g. bucket) to `starting_fleet` with stable ids, or correct the audit baseline documentation to state they are acquisition-only. |
| F-07 | Medium | **Overload wear uplift is never applied at Night.** `applyMachineWear` supports `loadT`/`ratedLoadT`, but `createMachinerySystem` calls it with `{hours, wearFactor, weather}` only (and the TMR path likewise). Even a credited overload would not accelerate wear. **Regression pair:** positive — with `loadT > ratedLoadT`, wear points multiply by `1 + loaderOverloadWearUpliftPct`; negative — current call yields the base uplift of 0. | Pass `loadT: order.actualLoadT` and `ratedLoadT` from the bound attachment/catalog row to `applyMachineWear` in `createMachinerySystem` (and the direct wear callers). |
| F-08 | Medium | **Adjacent-field flood spread is never populated.** `stampDrainageRunoff` accepts `spreadToFieldIds`, but no caller supplies it (`rg spreadToFieldIds` shows only the interface/function). A failed culvert therefore ponds only its own field; the “bad grade floods adjacent fields” path is unreachable. | In `advanceInfrastructureNight`, compute adjacent fields (e.g. same parcel/neighbouring field ids) and pass `spreadToFieldIds`; extend `drainageRunoffStampsFor`/flood bonus and crop damage consumers if adjacent-field impact is intended. |
| F-09 | Medium | **`machineryNeglectUpliftPct` has zero callers** (dead helper). The live path is `machineryNeglectUpliftWithLedger`. Calling the prompt anchor “live” overstates it. | Delete the dead helper or make it delegate to `machineryNeglectUpliftWithLedger`; document the live symbol in `lat.md`. |
| F-10 | Medium | **`applyMachineStormDamage` has no per-event idempotency stamp** (unlike `applyStructureWeatherDamage` which stores `lastStormDamageEventId`). Replaying the same event for the same state could re-apply condition loss to uncovered machines. | Add `lastStormDamageEventId` to `MachineState` (or a persisted damage-event stamp) and skip when it matches `input.eventId`, mirroring structures/assets. |
| F-11 | Medium | **Same-year re-construct is a silent charged no-op.** `applyStructureConstruction` and `applyInfrastructureConstruction` return `applied: false` when `constructYearIndex === clock.yearIndex`, while the work order still consumed loader fuel, wear and labour; no notice explains the no-op. | Emit a `CONSTRUCT_ALREADY_APPLIED_THIS_YEAR` notice and/or refuse `start_work_order` when the target already reached this year's cap; test the charged-but-no-op case. |
| F-12 | Medium | **Fence/gate failure has no livestock-escape consequence.** `DRAINAGE_ASSET_KINDS` excludes `fence`/`gate`; no engine consumer releases herds on failed fence/gate (only `failedInfrastructureKinds` feeds pasture assignment/irrigation, neither of which models escape). | Add a fence/gate failure consumer in livestock housing/paddock logic (or document the deliberate scope limit). |

### Low

| Id | Severity | Finding | Fix |
|---|---|---|---|
| F-13 | Low | **`MACHINE_STORM_DAMAGE` and `SAFETY_INCIDENT` notices lack a mapped enabling tool**; `IMPLEMENT_STRUCTURAL_BREAK` is absent from `NOTICE_TOOL_BY_CODE` (it carries an inline tool, but the map is incomplete). | Add these codes to `NOTICE_TOOL_BY_CODE` in `src/farmbench/engine/observe-alerts.ts` with `repair_machine` / `get_machinery_status`. |
| F-14 | Low | **`MACHINE_FIRE_OBSERVATION` and `STRUCTURE_CONSTRUCTED`/`INFRASTRUCTURE_CONSTRUCTED` notices are informational only** (no severity entry). | Add to severity sets if the consumer needs them above informational. |
| F-15 | Low | **Loader attachments have no structural-break hazard.** `tillageImplementBreakageHazard` covers only tillage implements; a bucket edge/blade/fork tine/mount structural break is not modeled, so the “structural failure” failure class is unimplemented for the loader set. | Add a bounded loader-attachment break hazard keyed by attachment id (condition/hours), mirroring the tillage curve. |

## Finding evidence contracts (caller chain, state, ledger/NAV, class)

| Id | Caller chain | Persisted before → after | Ledger / NAV effect | Class |
|---|---|---|---|---|
| F-01 | `start_work_order` → `createOperationWorkOrder` → `createWorkOrder`; `activate_work_order` → `machineCapabilityVerdict` (guard `constructEffect?.subTask !== undefined`) | No `subTask`/`actualLoadT` persisted; after fix `order.effectData.subTask` and `order.actualLoadT` set | none until gate fires; then hours uplift/refusal only | source-verified |
| F-02 | `machineCapabilityVerdict` → `loaderOperatorSafetyGate(worker)`; `manage_workforce(action=certify)` → `CERT_EXAM_IDS` | `worker.certifications` cannot gain `loader_operation` → after fix gains it | none on cert failure; cert exam cost on success | source-verified |
| F-03 | `machineCapabilityVerdict` computes `tipHazardPct`; no caller of `loaderHazardFires`/`recordLoaderViolation` | `state.safety.incidents` unchanged → after fix increments; `worker.fatigue`/`injury` set | liability via `INSPECTION_FINE_CENTS` (8000/15000/20000) once a producer exists | source-verified |
| F-04 | `buy_machine` → `loaderFuelStamp` → machine persisted | attachment has no `fuelTankL` in catalog → currently stamped 70 L + `winterDiesel:false`; after fix omitted | `refuel` pump could wrongly post fuel_expense/cash for an attachment today | source-verified |
| F-05 | `advanceWorkOrder`/completion → `applyFieldOperationCompletion` (only `construct_structure`) | completed `construct_infrastructure` order: asset `conditionPct` unchanged → after fix +10 once | no cash; `INFRASTRUCTURE_CONSTRUCTED` notice only after fix | source-verified |
| F-06 | `buildStartingState` reads `equipment.json.starting_fleet` | opening fleet has no loader → after fix/decision baseline either owns one or is documented acquisition-only | opening NAV unchanged by absence | source-verified |
| F-07 | `createMachinerySystem` → `applyMachineWear(machine, {hours, wearFactor, weather})` (no load) | wear base = hours×factor×0.1; after fix multiplied by `1+uplift` (≤2×) | repairs debit grows with accelerated wear | source-verified |
| F-08 | `advanceInfrastructureNight` → `stampDrainageRunoff` (no `spreadToFieldIds`) | stamp `spreadToFieldIds: []` → after fix contains adjacent ids | flood bonus and possible crop loss on adjacent fields | source-verified |
| F-09 | no caller of `machineryNeglectUpliftPct`; live `machineryNeglectUpliftWithLedger` in `machinery-system.ts` | n/a | dead helper only | source-verified |
| F-10 | `events.ts` → `applyMachineStormDamage` | machine `stormDamagePct`/`lastStormDamageDay`/`cause`, no event id; after fix stamp skips replay | condition loss/NAV double-count if the event replays | source-verified |
| F-11 | `applyFieldOperationCompletion` → `applyStructureConstruction` / `repair_infrastructure_asset` → `applyInfrastructureConstruction` | asset `conditionPct` unchanged on same-year second construct, no notice; after fix notice/refusal | fuel/wear/labour already spent with no benefit | source-verified |
| F-12 | `infrastructureBlocksField` (DRAINAGE_ASSET_KINDS omits fence/gate); `failedInfrastructureKinds` callers | failed `fence`/`gate` never blocks or releases herd; after fix adds consumer | none | source-verified |
| F-13 | `noticeEnablingTool` → `NOTICE_TOOL_BY_CODE` | `MACHINE_STORM_DAMAGE` / `SAFETY_INCIDENT` has no mapped tool; `IMPLEMENT_STRUCTURAL_BREAK` inline only | none | source-verified |
| F-14 | `noticeSeverity` sets | info-only notices remain low severity | none | source-verified |
| F-15 | `createMachinerySystem` structural break branch: `tillageImplementBreakageHazard` only | loader attachment no break roll; after fix adds bounded hazard and `outOfService` | repair quote on break | source-verified |

## Regression scenarios (required, not run)

| Id | Scenario | Positive assertion | Negative assertion |
|---|---|---|---|
| R-01 (F-01) | Construct order with wrong attachment | `start_work_order` with `subTask='dig'` + blade creates order carrying `subTask`; activation refuses `WRONG_ATTACHMENT`; no progress. | Without `subTask`, current order runs (documents gap) — must flip to refusal after fix. |
| R-02 (F-02) | Loader operator certification | Certified hand passes `loaderOperatorSafetyGate` and activates. | Uncertified hand refused `LOADER_TRAINING_REQUIRED`; no state change. |
| R-03 (F-03) | Seeded tip hazard | With a forced draw inside `loaderHazardFires`, worker injury/fatigue and `loader_tip` violation persist; `SAFETY_INCIDENT` notice emitted. | Draw outside hazard leaves worker available, no violation. |
| R-04 (F-04) | Buy attachment | Bucket purchase has no `fuelTankL`; `refuel(bucket)` returns `POWER_UNIT_REQUIRED`. | Loader purchase still has 70 L. |
| R-05 (F-05) | Construct infrastructure | Completed `construct` order on a ditch raises `conditionPct` by 10 once and emits `INFRASTRUCTURE_CONSTRUCTED`. | Replay of completion does not raise it a second time. |
| R-06 (F-07) | Overload wear | `applyMachineWear` with `loadT > ratedLoadT` produces `1 + uplift` wear vs base. | No-load call is unchanged. |
| R-07 (F-08) | Failed culvert runoff | Failed culvert writes `runoffStamps[0].spreadToFieldIds` with an adjacent field. | No adjacent fields → empty spread. |
| R-08 (F-10) | Storm replay | Same `eventId` replayed does not re-damage a machine. | New `eventId` damages once. |
| R-09 (F-11) | Second construct same year | Second order returns/notices `CONSTRUCT_ALREADY_APPLIED_THIS_YEAR`; no extra condition gain. | First order still applies +10. |

Note: the source test suite has numerous passing tests for these modules; this pass did
not run them.

