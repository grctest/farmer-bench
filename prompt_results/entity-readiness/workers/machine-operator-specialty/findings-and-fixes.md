# Findings and fixes — machine-operator specialty

Ranking: **Critical 0 · High 4 · Medium 7 · Low 2**. All findings are `source-verified` (read from current `src/` on 2026-11-25). No runtime claim is made; no dispatcher probe was authorized.

---

## F-01 — High — Machine-operator specialty and 0.6 skill floor are optional at work-order binding

**What is wrong.** `WORKER_SPECIALTIES.machine_operator.minSkill = 0.6` (`engine/workforce.ts:31`) is enforced only when *assigning* a specialty (`setWorkerSpecialty`, `workforce.ts:505-523`). The actual execution gate `operatorQualifiedForOperation` (`engine/scheduler/index.ts:239-307`) uses `FIELD_WORK_MIN_SKILL = 0.5` (`:205-206`, checked at `:263`) and rejects a wrong specialty only when `seam?.specialty !== undefined` (`:264-274`). An unspecialized 0.55-skill hired hand can therefore bind and complete till/plant/harvest/haul/etc. Activation (`tools/registry-work-order-activation.ts:90-884`) likewise has no specialty/skill gate for machine operations (it only gates spray certs and haul CDL). The map `SPECIALTY_FOR_OPERATION` (`scheduler/index.ts:208-228`) is therefore advisory for any worker with no specialty set.

**Fix.** In `engine/scheduler/index.ts#operatorQualifiedForOperation`: replace `FIELD_WORK_MIN_SKILL` with `WORKER_SPECIALTIES[requiredSpecialty].minSkill` when a required specialty exists (keep 0.5 only for operations with no map entry), and require `seam?.specialty === requiredSpecialty` rather than only checking a mismatch when set. Apply the same predicate at the start of `tools/registry-work-order-activation.ts#activateOperationWorkOrder` so a proposed order cannot be bound by an unqualified hand before the next tick re-check.

**Positive regression.** Hire a market candidate at skill 0.7, set `specialty: 'machine_operator'`, create a `harvest` order → activation succeeds and `observe.readiness.operatorQualified === true`.
**Negative regression.** Hire at skill 0.55 with no specialty (or with `specialty: 'spray_hand'`) → `activate_work_order` returns `SPECIALTY_REQUIRED`/`INSUFFICIENT_SKILL` and the order stays proposed/queued with no fuel, engine hours or crop work minted.

---

## F-02 — High — A machine grounded below condition 40 keeps working an already-bound order

**What is wrong.** Grounding is enforced at bind time (`engine/scheduler/machine-capability.ts:81-92`, `tools/registry-work-order-activation.ts:118-128`) and grounds are excluded from *new* capacity slots (`engine/scheduler/capacity.ts:65,91`). But the active-order loop `engine/scheduler/index.ts:567-586` checks only `machine.condition <= 0 || machine.outOfService === true`. Condition decays through use (`applyMachineWear`, `engine/machinery.ts:175-198`), so a machine can cross 40 mid-order and continue producing at the reduced band rate (`machineWorkRateFactor`, `:213-221`) until condition reaches 0 or a breakdown sets `outOfService`.

**Fix.** In `engine/scheduler/index.ts#runScheduler` active loop (around `:569`), add `machineGrounded(machine)` to the rejection condition and pause with reason `machine grounded — service required` (code `MACHINE_GROUNDED`), with an observation alert naming `schedule_maintenance`/`repair_machine`. Mirror the check in `resumeWeatherPausedOrders`/`applyResumeDecisionPlan` so a resume cannot rebind a grounded machine.

**Positive regression.** Service a grounded machine (condition 39 → 100 via `schedule_maintenance` at Night, `engine/machinery-system.ts:1139-1214`) → order resumes and completes with normal band rate.
**Negative regression.** Set an active order's machine to condition 39 → next tick pauses the order with zero progress and a `MACHINE_GROUNDED` notice; no crop work, fuel or hours settle.

---

## F-03 — High — Contractor fallback bypasses operator, header and combine-setting gates

**What is wrong.** `tools/registry/machinery.ts:1240-1316` (`hire_contractor` immediate path) builds synthetic orders with `status: 'complete'`, `machineId: 'CONTRACTOR'`, `operatorId: 'CONTRACTOR'`, and `effectData` containing only `kind: 'harvest_crop'` and `cropId`. It calls `applyCropWorkOrderCompletion` directly: no `operatorQualifiedForOperation`, no `headerCoversCrop`/`headerCompatibilityForCrop`, no `combineLossFromSettings`. Result: contractor harvest is header-agnostic and loss-free, an economic advantage over the owned machine path. Separately, `runScheduler` (`engine/scheduler/index.ts:469-472,780-839`) never routes a capacity-shortfall order to a contractor; the order merely stays queued.

**Fix.** In `tools/registry/machinery.ts` contractor harvest/till branch, build `effectData` with the published header id and combine settings (or require them as tool args) and route through `engine/scheduler/machine-capability.ts#machineCapabilityVerdict` plus `engine/crop-completion.ts` combine-loss settlement. In `engine/scheduler/index.ts#runScheduler`, emit a `CAPACITY_SHORTFALL` notice naming `hire_contractor` on orders left queued for lack of qualified operator/machine.

**Positive regression.** Contractor harvest of a standing corn crop with a soybean header → `IMPLEMENT_INCOMPATIBLE`; with out-of-window fan/speed → rotor loss and sample grade persisted on the contractor lot.
**Negative regression.** Today's path accepts any crop with zero settings loss; confirm the fix rejects/penalizes it.

---

## F-04 — High — Legacy `hire_contractor(acres, rateCentsPerAcre)` accepts a caller-declared rate

**What is wrong.** `tools/registry/machinery.ts:900-951` allows an agent to omit `service` and supply an arbitrary positive integer `rateCentsPerAcre`, then posts that exact amount as a cash sink (`contractor_expense`/`cash`). Unlike the capacity-checked branch (`:953-1329`) and `engine/contractor-capacity.ts#contractorWeekQuote`, no published rate authority is consulted. This is caller-controlled economics: it can burn arbitrary cash and distort NAV independently of the contractor market, contradicting the v6 settlement-trust claim in `lat.md/v6-remediation.md`.

**Fix.** Remove the legacy branch, or derive the rate from `contractorWeekQuote(seed, service, weekIndex)` for a default service and echo caller-supplied `rateCentsPerAcre`/`rate` in `ignoredArgs`.

**Positive regression.** `hire_contractor(acres=100, rateCentsPerAcre=999999)` posts the catalog-derived quoted rate, not 99,999,900 cents.
**Negative regression.** Today's path posts the caller's huge rate; confirm the fix caps it at the published curve.

---

## F-05 — Medium — Caller-supplied `workerId` can collide with `W-owner`

**What is wrong.** `tools/registry/labor.ts:324-342` accepts `workerId` from the caller (default `W-${existing.length + 1}`) and rejects only duplicates among existing `labour.workers`. At opening there is no labour seam, so `workerId: 'W-owner'` is accepted. `engine/scheduler/index.ts:246-256` and `tools/registry-work-order-activation.ts:158-192` treat `operatorId === 'W-owner'` as the owner, exempt from specialty, certification and spend-authority checks. Canonical uniqueness `engine/state/invariants.ts#assertUniqueIds` (`:787-844`) does not include worker ids; only worker seams are uniqueness-checked (`invariants-foundation.ts:390`).

**Fix.** Reserve `ORG_OWNER_ID` (`engine/delegation.ts:29`) in `hire_worker` (return `WORKER_ID_RESERVED`), and add `state.labour?.workers.map(w => w.id)` to `assertUniqueIds` in `engine/state/invariants.ts`.

**Positive regression.** `hire_worker(workerId: 'W-owner')` → `WORKER_ID_RESERVED` with unchanged state; invariant still passes.
**Negative regression.** Today's call creates a hired hand that the scheduler treats as the owner; confirm the fix blocks it.

---

## F-06 — Medium — PPE is never checked or consumed by a machine work order

**What is wrong.** `PPE_PROFILES` (`engine/labour-compliance.ts:124-138`) lower injury hazard through `ppeStatus().factor` in Night rolls (`engine/labor-system.ts:120,145,329`) and the dispatcher exposure guard (`runner/dispatcher.ts:184`). No work-order handler references PPE (`tools/registry-work-order-activation.ts`, `engine/scheduler/index.ts:239-307`). A machine order therefore has no `PPE_REQUIRED` rejection or per-order PPE consequence; buying PPE only changes a global hazard multiplier.

**Fix.** In `tools/registry-work-order-activation.ts#activateOperationWorkOrder`, for machine operations require `ppeHazardFactor(state) < 1` (or an explicit `ppe` argument consumed from stock) and return `PPE_REQUIRED` with `enablingTool: 'buy_ppe'`; stamp `ppeReady` on the active order and price hazard into `breakdownHazard` per bound operator in `engine/machinery-system.ts`.

**Positive regression.** Buy one respirator for the hired operator → machine order activates with `ppeReady: true`; missing PPE → `PPE_REQUIRED` naming `buy_ppe`, no state mutation.
**Negative regression.** Today's no-PPE order activates identically to a PPE-equipped one; confirm the fix differentiates.

---

## F-07 — Medium — Caller-declared hire skill can forge a nominal machine operator

**What is wrong.** `tools/registry/labor.ts:159-168`: when an `index` is not supplied (or `skill` is supplied) the caller sets `skill` directly, defaulting to 1 — comfortably above the 0.6 specialty floor. The seeded `hireMarketCandidate` path binds skill only when `index` is given and `skill` is omitted. An agent can therefore synthesize a high-skill operator without market draw or cost differential.

**Fix.** When the caller requests `specialty` or a machine role at hire, derive skill from the seeded market candidate (`hireMarketCandidate`) and echo caller `skill` in `ignoredArgs`; or cap caller skill to the market band for that week and seed.

**Positive regression.** Hire with `index=0` and no `skill` → skill equals the published candidate skill; caller `skill=2` ignored and reported.
**Negative regression.** Today `hire_worker(skill=2)` yields skill 2 immediately; confirm the fix rejects or ignores it.

---

## F-08 — Medium — Priced header-mismatch harvest loss is unreachable; mismatch is a hard block

**What is wrong.** `engine/harvest.ts:280-294` (`headerMismatchOutcome`) prices an 18% field loss and 5% dockage, and `crop-completion.ts:1161` writes `headerMismatch` onto the lot. But an incompatible header is refused at order creation (`tools/registry-work-order-harvest.ts:120-139`) and binding (`engine/scheduler/machine-capability.ts:169-201`), and `engine/harvest.ts:304-308` explicitly documents that the priced branch must remain unreachable by an illegal order. The advertised "mismatched header raises real harvest loss persisted on the lot" therefore does not occur in legal play.

**Fix.** Add a deliberate `headerOverride: true` argument (accepted at activation with a risk acknowledgement) that stamps `effectData.headerMismatch = true` and permits binding, so `harvestToInventory` prices the mismatch loss; otherwise remove the priced-helper claim from the advertised surface.

**Positive regression.** With `headerOverride`, harvest corn with a soybean header → lot carries `headerMismatch: true`, reduced quantity and dockage.
**Negative regression.** Without override, mismatch → `IMPLEMENT_INCOMPATIBLE` (current behavior, retained).

---

## F-09 — Medium — Combine setting windows are unvalidated and fatigue does not modulate harvest loss

**What is wrong.** `engine/harvest.ts:241-258` (`combineSettingsInBounds`) has no callers (grep confirms definition only). `createHarvestWorkOrder` reads concave/fan/speed but does not validate them (`tools/registry-work-order-harvest.ts:160-178`); out-of-window settings are priced into loss at settlement (`crop-completion.ts:995-1000,1148-1162`) rather than rejected. Separately, `workerSkillFactor` (`engine/workforce.ts:650-661`) combines performance and skill but no fatigue, so a fatigued operator's lot value equals a rested operator's lot value for identical settings.

**Fix.** Call `combineSettingsInBounds` in both `createHarvestWorkOrder` and `activateOperationWorkOrder`, returning `COMBINE_SETTINGS_OUT_OF_BOUNDS` with bounds in `data`; add a fatigue term to `workerSkillFactor` (or a dedicated `operatorConditionLossFactor`) consumed at `crop-completion.ts:1147`.

**Positive regression.** `fanRpm: 1600` → validation rejection naming the allowed 400–1500 window; fatigued operator (fatigue 85) → lower settled lot value than fatigue 10 at identical settings.
**Negative regression.** Today both calls are accepted and settle identically; confirm the fix differentiates.

---

## F-10 — Medium — Standing duty is a care-chore rotation, and `manage_workforce` cannot hire

**What is wrong.** The prompt expects `manage_workforce` to hire or assign the role and `setStandingDuty` to place the operator on the right work days. `manage_workforce` actions are `roster/run_round/gaps/spend_limit/specialty/certify` (`tools/registry/workforce.ts:50-173`) — no `hire`; `hire_worker` is a separate tool (`tools/registry/labor.ts:94`) whose role vocabulary omits `machine_operator` (`:107-121`). `setStandingDuty` takes a `CareTask` and `intervalDays` (`engine/workforce.ts:184-191`), so a "standing duty" for this role is a herd-care chore, not a field-operation roster; `workerAvailable` (`labor.ts:191-198`) does not consult duties.

**Fix.** Either add a `hire` action with `role: 'machine_operator'` to `manage_workforce` and map it to `hire_worker`'s handler, or document the two-step hire→`specialty` flow in the tool description and observation `crewHint`. If field-operation standing rosters are intended, extend `StandingDutyRecord.task` to a work-order operation and have `advanceStandingDuties` create queued work orders rather than only care records.

**Positive regression.** Agent can discover and execute a single `manage_workforce` action that yields an employed, specialized operator; a standing field-operation duty materializes a work order at Night.
**Negative regression.** Today `manage_workforce(action='hire')` returns `VALIDATION_ERROR`; confirm the fix's behavior.

---

## F-11 — Low — Symbol/path drift between prompt, docs and source

**What is wrong.** Prompt §4 cites `src/farmbench/engine/labor-management.ts#hireMarketCandidate/hireWorker`; the file is `engine/labour-management.ts` (British spelling). `TASK_KIND_SPECS` (`engine/task-assignments.ts:40-127`) does not include field operations; the machine-operator chore mapping is `SPECIALTY_TASK_REQUIREMENTS` (`:403-413`). `SPECIALTY_FOR_OPERATION` (`engine/scheduler/index.ts:209`) is module-private (not exported), and `WorkerState` carries `role`, not `specialty` (`engine/labor.ts:19-56`).

**Fix.** Update the audit prompt's symbol references to the actual paths/names, or add a re-export `export { SPECIALTY_FOR_OPERATION }` if a tool-facing contract needs it; no engine behavior change required.

**Positive regression.** All cited symbols resolve by `lat check`/symbol lookup.
**Negative regression.** N/A (documentation drift; no runtime effect).

---

## F-12 — Medium — Cold/lay-up/fuel gates are post-hoc; no de-lay-up recovery

**What is wrong.** Fuel reserve burns from above 5 L and stalls an active order only after partial work (`engine/machinery-system.ts:243-258,276-288`); cold start raises breakdown probability and cold-soak condition loss (`:181-216,1082-1108`); `lay_up_machine` posts a storage charge and stamps `laidUp` (`machinery.ts:990-1056`) but `laidUp` never gates binding and no public tool clears it (grep). These are real consequences, not notices, but they are not pre-binding blockers and lay-up has no in-run recovery path.

**Fix.** Add a pre-binding burn estimate to `machineCapabilityVerdict` that compares planned litres to `FUEL_TANK_RESERVE_L` usable litres; gate binding on `laidUp === true` with code `MACHINE_LAID_UP` naming an `unlay_machine` action (new tool in `tools/registry/machinery-logistics.ts` that clears `laidUp`/`layUpRequested` and posts any re-prep cost).

**Positive regression.** A planned burn exceeding usable litres → activation rejected with `FUEL_RESERVE_LOW` naming `refuel`; a laid-up machine → `MACHINE_LAID_UP` naming `unlay_machine`; after refuel/unlay the order activates.
**Negative regression.** Today both activate and stall later; confirm the fix blocks earlier.

---

## F-13 — Low — Standing-duty assignee rotates on a global completion counter

**What is wrong.** `engine/workforce.ts:317-319` selects the assignee via `duty.assignees[completions.length % duty.assignees.length]`, where `completions` is the global duty-completion list, not the per-duty history. The rotation therefore depends on unrelated duties' completion counts, so "places the operator on the right days" is only loosely true.

**Fix.** Use a per-duty completion count: `duty.assignees[dutyCompletionCountFor(state, duty.id) % duty.assignees.length]`, deriving the count from `StandingDutiesState.completions.filter(c => c.dutyId === duty.id).length`.

**Positive regression.** With two duties and two assignees, each duty rotates A→B independently on its own interval.
**Negative regression.** Today adding an unrelated duty completion shifts another duty's next assignee; confirm the fix isolates rotations.
