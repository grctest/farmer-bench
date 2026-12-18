# Findings and fixes — skid loader bucket (`skid_loader_bucket`)

Source-first re-audit. Ranked Critical / High / Medium / Low. Every finding names the exact file/symbol to change and a paired positive and negative regression scenario. No source, test, catalog, config or `lat.md/` file was modified.

| ID | Severity | Status | Title |
|---|---|---|---|
| SLB-CONSTRUCT-GAIN | Critical | Open | Construct condition gain is a flat 10 points, not priced by work performed |
| SLB-USED-NAV | Medium | Open | Used purchase enters NAV ~56% below its 75,000c price |
| SLB-GATES-DEAD | Medium | Open | Loader sub-task suitability, overload and operator-safety gates are unreachable at work-order activation |
| SLB-03-ECON | Medium | Open | No fixed-seed 365-day profitability evidence for the attachment |
| SLB-LAYUP-AUTO | Low | Open | Night lay-up ignores `layUpRequested`; every machine is laid up and charged 8,500c in a freeze |

No High finding. No finding was re-probed at runtime.

---

## SLB-CONSTRUCT-GAIN — Critical (open)

**Claim.** A `construct` work order bound to `skid_loader_bucket` restores a flat `CONSTRUCT_CONDITION_GAIN_PCT = 10` structure condition points regardless of hours worked, bucket rated load, actual load, fuel burned, or pre-existing damage. One minimal dig order restores as much as a full day of earthmoving, so the attachment's work has no priced effect on the structure condition or resale that NAV consumes. The gain is idempotent on `lastConstructWorkOrderId`.

**Evidence.** **source-verified**: `src/farmbench/engine/infrastructure-assets.ts#CONSTRUCT_CONDITION_GAIN_PCT` (line 111 = 10), `#applyStructureConstruction` (1540–1609; gain clamp 1567, idempotency 1571, condition write 1580, resale recompute 1581–1589); `src/farmbench/tools/registry-work-orders.ts#createOperationWorkOrder` pins `conditionGain` at 867 and 891 and echoes a caller value in `ignoredArgs` (846–848, 1313–1315); `src/farmbench/engine/crop-operations.ts#applyFieldOperationCompletion` (1605–1613) passes that gain; `src/farmbench/engine/scheduler/index.ts` calls the completion at 2616. The prompt's current-implementation note confirms EQ-C1 remains Critical.

**Exact fix.** `src/farmbench/engine/infrastructure-assets.ts#applyStructureConstruction` — replace the flat `conditionGain` with a priced gain derived from persisted work inputs already on the completed order (`lastProgressHours`, `actualLoadT`, `effectData.kind`, and the bound machine's catalog `ratedLoadT` / `suitableConstructTasks`), clamped to `[0, 100]` and floored at the current flat 10 so a minimal order still restores a priced minimum. Thread the computed gain through `src/farmbench/engine/crop-operations.ts#applyFieldOperationCompletion`; keep `src/farmbench/tools/registry-work-orders.ts#createOperationWorkOrder` as the caller-value-rejecting boundary and add the priced inputs to `ignoredArgs` when supplied by the caller. Retain the `lastConstructWorkOrderId` once-key.

**Regression scenarios.**
- **Positive:** two completed bucket orders of different worked hours/load on identical damaged structures restore materially different condition and resale; scaling hours up monotonically increases the gain and a replay of the same `workOrderId` restores nothing extra.
- **Negative:** a minimal/zero-hour order restores only the published priced minimum; a caller-supplied `conditionGain` is still ignored/echoed and cannot inflate the write; condition and resale never exceed 100/full basis.

---

## SLB-USED-NAV — Medium (open)

**Claim.** A used bucket costs 75,000c but mints at condition 58 / 2,000 h with `fullConditionValueCents = 150,000c` and `resaleValueCents = realisticResaleValueCents(...) = 32,625c`. The published "used price" is discounted again by condition (58%), hours (0.40), age (0.10) and a 0.25 sale haircut, so 56.5% of the purchase price vanishes from NAV at acquisition and an immediate resale nets only ≈16,646c.

**Evidence.** **source-verified** arithmetic: `src/farmbench/tools/registry/machinery.ts#machineryToolEntries` used mint at 1162–1196; `src/farmbench/engine/machinery.ts#realisticResaleValueCents` (580–595), `#resaleValueAtCondition` (506–518), `#USED_MACHINE_SALE_HAIRCUT_PCT` (1897 = 0.25); `src/farmbench/engine/transaction-friction.ts#appraisalResaleCents` (122–137); `src/farmbench/engine/scoring.ts#computeNav` (780–781). Catalog used price is **committed-artifact** (`equipment.json` 456).

**Exact fix.** `src/farmbench/engine/machinery.ts#realisticResaleValueCents` / `src/farmbench/tools/registry/machinery.ts#machineryToolEntries` (used-mint branch) — derive the acquisition basis from the catalog used price so the condition/hours/age/haircut stack is applied once, not on top of an already-discounted price: for a used purchase stamp `fullConditionValueCents` from the used price and recompute resale from that basis (or publish and use a single reconciled used-basis helper shared by NAV and the sale quote). Keep new-unit behavior unchanged.

**Regression scenarios.**
- **Positive:** buying used at 75,000c recognises a NAV consistent with the published used basis; an immediate `sell_machine` reconciles to the minted NAV with exactly one commission/transport deduction and no second haircut.
- **Negative:** a used purchase cannot mint NAV above its price; new-vs-used NAV differs only by the published condition/hours basis; flipping used cannot create cash.

---

## SLB-GATES-DEAD — Medium (open)

**Claim.** The activation-time loader block in `machineCapabilityVerdict` is gated on `constructEffect?.subTask !== undefined`, but no writer ever stamps `subTask` into `effectData`: `createOperationWorkOrder` builds `constructEffect` with only `conditionGain`, `requiredAttachmentId` and `attachmentKind` (864–894), and `start_work_order` passes no `effectData`. Consequently the sub-task suitability gate, overload refusal, tip-hazard and `loaderOperatorSafetyGate` never run at activation, and `loaderOverloadWearUpliftPct` has no live settlement caller (`applyMachineWear` is called at `machinery-system.ts` 497/518 without `loadT`/`ratedLoadT`). Only the optional exact-attachment selector gate (SLB-01, resolved) still fires.

**Evidence.** **source-verified**: `src/farmbench/engine/scheduler/machine-capability.ts#machineCapabilityVerdict` (112; exact-attachment gate 385–424; dead `subTask` block 435–519); `src/farmbench/tools/registry-work-orders.ts#createOperationWorkOrder` (864–894); `src/farmbench/tools/registry/scheduler.ts#schedulerToolEntries` (342–382); `src/farmbench/engine/machinery.ts#applyMachineWear` (265–295) and `src/farmbench/engine/application-constraints.ts#loaderOverloadWearUpliftPct` (2043–2057); grep shows no `subTask:` writer in `src/farmbench`.

**Exact fix.** `src/farmbench/tools/registry-work-orders.ts#createOperationWorkOrder` — read `subTask`/`sub_task` from input, validate against `CONSTRUCT_SUB_TASKS`, and stamp it into `constructEffect` (and advertise it in `start_work_order`'s schema via `schemaWithExtraArgs`). Then pass `actualLoadT` and `ratedLoadT` from the bound machine/catalog into `applyMachineWear` in `src/farmbench/engine/machinery-system.ts#createMachinerySystem` so overload uplift is settled, keeping `machineCapabilityVerdict` as the single activation authority.

**Regression scenarios.**
- **Positive:** a construct order stamped `subTask: 'grade'` bound to a bucket refuses at activation with `WRONG_ATTACHMENT` and `enablingTool: 'configure_machine'`; an overloaded bucket lift is refused and, when accepted, increases wear via `loaderOverloadWearUpliftPct`.
- **Negative:** a bucket order with `subTask: 'dig'` and rated load still binds and completes; a caller-supplied `subTask` outside the published enum is rejected rather than silently widening the gate.

---

## SLB-03-ECON — Medium (open)

**Claim.** No fixed-seed 365-day run establishes that the attachment is economically viable: construction value delivered per bucket-hour is unmeasured (because the gain is flat), and source-derived immediate-resale arithmetic is strongly negative for both new (≈55,875c loss) and used (≈58,354c loss) purchases. Neither generic reference profitability nor one seed establishes entity profitability.

**Evidence.** **source-verified** wiring plus **source-derived** arithmetic (stages 8 and 10); **committed-artifact** reference-year seed `3` in `lat.md/scoring.md`. No **runtime-probed** evidence exists.

**Exact fix.** Add a scripted, fixed-seed 365-day scenario (seed `3`, `standard` ruleset, committed opening state) that buys/uses/services/resells the bucket, publishes cash and NAV deltas plus hours/condition persistence, and asserts a non-negative construction-value-per-hour measure once SLB-CONSTRUCT-GAIN is priced. Keep the scenario opt-in so it does not enter scored runs. Wire the result into the reference-year checker; do not claim profitability from a single seed.

**Regression scenarios.**
- **Positive:** the scripted season reaches terminal state with a reconciled cash/NAV ledger and a bucket-specific value-per-hour figure; a second season starts from persisted hours/condition.
- **Negative:** a run that cannot complete the construct work or that double-posts fuel/repair/resale fails the reconciliation rather than being reported profitable.

---

## SLB-LAYUP-AUTO — Low (open)

**Claim.** `applyMachineLayUp` starts with `const automatic = true`, so in any freezing season every owned machine — including the bucket — is laid up and charged 8,500c on the first freezing night regardless of `layUpRequested`. The non-automatic branch that consults `layUpRequested` is unreachable, so the public `lay_up_machine` tool's request decision is a dead gate and the 8,500c is forced on the agent.

**Evidence.** **source-verified**: `src/farmbench/engine/machinery-system.ts#applyMachineLayUp` (2442–2489; `automatic = true` at 2443, unreachable request check at 2446–2459 and 2463), `#MACHINE_LAY_UP_COST_CENTS` (2356 = 8,500); `src/farmbench/tools/registry/machinery-logistics.ts#layUpToolEntry` (1517–1745) posts the same charge once and returns explicit `NO_COVERED_STORAGE`/`SHED_FAILED` codes. `lat.md/machinery-labor.md` documents tool-driven lay-up (**committed-artifact**).

**Exact fix.** `src/farmbench/engine/machinery-system.ts#applyMachineLayUp` — set `automatic = false` (or gate the nightly pass on `machine.layUpRequested === true`) so only machines explicitly requested through `lay_up_machine` are laid up and charged; keep the covered-shed, busy-machine and `layUpProtectionActive` guards. If automatic protection is intended, update the documented authority and emit a notice that no cash was posted without an explicit request.

**Regression scenarios.**
- **Positive:** a freezing night with no `layUpRequested` leaves the bucket in service with no 8,500c debit; calling `lay_up_machine` lays it up once and posts exactly one 8,500c line.
- **Negative:** a machine already laid up for the year is not charged twice; a laid-up bucket still cannot bind to a work order until `unlay_machine`.

---

## Resolved since prior audit (verified in current source; not re-reported as open)

| Prior ID | Status | Current-source evidence |
|---|---|---|
| COMMON-06 — `recommendationId` absent from closed `buy_machine` schema | Resolved | `src/farmbench/tools/input-schema-fallbacks.ts#fallbackArgKeysFor` (1401) merges `#DEALER_HANDLER_ARG_KEYS` (1367–1373) listing `recommendationId`; `src/farmbench/tools/registry-types.ts#TOOL_ARG_ALIASES` (313) maps `recommendation_id`; `src/farmbench/runner/dispatcher.ts#invokeToolCore` normalizes at 1361. |
| COMMON-08 — lay-up was a silent Night no-op | Resolved | `src/farmbench/tools/registry/machinery-logistics.ts#layUpToolEntry` (1517–1745) is provider-visible, returns `NO_COVERED_STORAGE`/`SHED_FAILED`, posts one 8,500c line. SLB-LAYUP-AUTO above is a distinct, narrower drift. |
| "Invariants only at effect/tick boundaries" | Resolved | `src/farmbench/engine/state/invariants.ts#assertStateInvariants` called from `src/farmbench/runner/dispatcher.ts#invokeToolCore` (1620) on post-invoke state. |
| F-EQ-02 — odometer live only in realism ruleset | Resolved | `src/farmbench/engine/machinery-system.ts#applyMachineOdometer` called unconditionally at 671 in every ruleset/phase; CHANGELOG line 139. |
| SLB-01 (was High) — attachment selectors reach construct gate | Resolved | `src/farmbench/tools/registry-work-orders.ts#createOperationWorkOrder` reads `requiredAttachmentId`/`attachmentKind` (881–894); `start_work_order` advertises them (`src/farmbench/tools/registry/scheduler.ts` 348–367); `src/farmbench/engine/scheduler/machine-capability.ts#machineCapabilityVerdict` enforces them (385–424). |
| SLB-02 / SLB-CONFIGURE-BEFORE-BIND — "configure-before-bind refused" | Resolved (source supersedes prompt caveat) | `src/farmbench/tools/registry/machinery-configure.ts#configureMachineToolEntry` description at 152–153 explicitly permits pre-bind configuration; with no bound order `checkMachineConfigure` returns ok (962–980) and result carries `plannedOnly: true` (852–854). Unowned attachment still refused by `#resolveFleetBinding` (46–60). |
| SLB-DOC — repair-basis drift | Resolved | `lat.md/machinery-labor.md` documents stable `fullConditionValueCents`; `src/farmbench/engine/machinery.ts#dealerRepairQuoteCents` (1062) and `#machineRepairQuote` (1129) use it. |
| Prior pack index note ("12-stage skeleton") | Superseded | The current prompt specifies 10 section-3 stages; this pack has one document per prompt stage. Prior files `11-*` / `12-*` were stale and removed from the target folder. |

Back to the [pack index](README.md).
