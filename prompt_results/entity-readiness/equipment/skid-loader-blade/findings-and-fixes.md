# Findings and fixes — skid loader blade

Re-derived 2026-12-29 from the current tree for
`prompts/plan-prompt/equipment-40-skid-loader-blade.md`.
Evidence: `source-verified` (plus `committed-artifact` where a checked-in test
is cited). Runtime: not probed (no dispatcher, `bun test`, or provider run).

Resolved items from the prior pass that are confirmed current (not re-reported):
BLF-01 (attachment selectors on `start_work_order` + attachment-scoped
construct gate), BLF-DOC (repair-basis drift), common 06/08, invariant
post-invoke sweep, and unconditional `applyMachineOdometer`.

| Id | Severity | Finding | Exact fix | Positive regression | Negative regression |
|---|---|---|---|---|---|
| EQ-C1 / BLF-C1 | **Critical** | `src/farmbench/engine/infrastructure-assets.ts#applyStructureConstruction` grants a flat `CONSTRUCT_CONDITION_GAIN_PCT = 10` points regardless of acres/hours; a 1-acre blade job (~0.4 h) lifts a 70% barn by ~+357,143¢ NAV and a 70% machine shed by ~+285,714¢, once per structure per year. NAV is minted from a worker/order label, not work performed. | Price the gain in `applyStructureConstruction` from the completed order's worked acres/engine-hours (or a published points-per-acre rate) with a published per-structure annual cap; do not use a flat constant. | A 1-acre construct advances structure condition by `min(cap, acres × rate)` (< 10 points) and NAV moves by the same ratio. | A 40-acre job cannot exceed the published annual cap; a caller `conditionGain` remains in `ignoredArgs` and changes nothing. |
| BLF-H1 | **High** | `src/farmbench/tools/registry-work-orders.ts#createOperationWorkOrder` never reads or stamps `subTask` / `actualLoadT` on a `construct_structure` effect. `src/farmbench/engine/scheduler/machine-capability.ts#machineCapabilityVerdict` gates loader suitability and overload only when `constructEffect.subTask !== undefined`, so the loader gate is dead on the public path. A bare `skid_loader` (which also has `construct`) or the wrong attachment can complete a construct job whenever `requiredAttachmentId` is omitted. | Read `subTask`, `actualLoadT` and `attachmentId` in `createOperationWorkOrder` for `operation === 'construct'` and stamp them onto the effect (echo ignored values); require a sub-task or derive it from the attached catalog row's `suitableConstructTasks`. Admit both keys in `TOOL_ARG_KEYS_BY_NAME` / `ALL_TOOL_ARG_KEYS` (`src/farmbench/tools/input-schema-fallbacks.ts`). | Order with `subTask: 'grade'` bound to forks is refused `WRONG_ATTACHMENT` (`enablingTool: configure_machine`). | Order with `actualLoadT: 2.0` on the 1.2 T blade is refused `LOADER_OVERLOAD`, and an accepted overload adds `loaderOverloadWearUpliftPct` to `applyMachineWear`. |
| BLF-02 / BLF-06 | Medium | `configure_machine` handler reads `subTask` / `actualLoadT` but neither key exists in the generated provider schema or the validation key set (`ALL_TOOL_ARG_KEYS`), so a provider cannot trigger the configure-time suitability/overload gate. Also the current contract (configure-without-operation allowed; description says so) contradicts two committed tests that still assert refusal: `tests/unit/asset-fixes-machinery.test.ts` (SLB-004) and `tests/unit/final-equip-skidloader.test.ts` ("configure_machine requires an operation"). | Add `subTask`/`sub_task` and `actualLoadT`/`actual_load_t` to `TOOL_ARG_KEYS_BY_NAME['configure_machine']` and `ALL_TOOL_ARG_KEYS`; reconcile the two tests with the documented pre-bind contract (either update them or re-impose the gate and update the description). | Provider schema for `configure_machine` lists `sub_task` and it reaches `checkMachineConfigure`. | A call with `sub_task` validates and returns a specific `WRONG_ATTACHMENT`/`LOADER_OVERLOAD`, not a schema error. |
| BLF-03 (BLF-M2) | Medium | Economics are not evidenced: no fixed-seed 365-day probe; the blade's own buy/resell spread is negative (new 180,000 → 135,000 quote; used 90,000 → 39,150 NAV) and its only return is the Critical flat construct grant. | After EQ-C1 is fixed, add a fixed-seed counterfactual (blade arm vs no-blade arm) and a 365-day run; publish the delta. Keep catalog prices only if a priced construct job clears the buy/resell spread. | Careful arm with a priced 40-acre construct beats the control arm on NAV by the priced job value. | A blade-only arm with no construct work shows a net loss (25% haircut) and is reported as such. |
| BLF-L1 | Low | `src/farmbench/engine/scheduler/machine-capability.ts#machineCapabilityVerdict` `requiredAttachmentId` refusal always sets `enablingTool: 'configure_machine'`, even when the required attachment is not owned (no path to buy). | Select `buy_machine` when `requiredAttachmentId` is absent from `state.machinery.machines`, otherwise `configure_machine`. | An unowned required attachment returns `enablingTool: 'buy_machine'`. | An owned-but-unbound attachment returns `enablingTool: 'configure_machine'`. |
| BLF-L2 | Low | The 500 km service clock is effectively unreachable for a construct-only blade (only 4 km per switch trip); it is a general machinery rule, not a blade defect. | Optional: document that the 100 h clock is the live cadence for yard loaders, or add a mt/odometer basis for yard work. | A blade with 100+ h is due for service and blocked until serviced. | A blade at 99 h is not due and can still run. |

## Scope guardrails respected

- The audit targeted `skid_loader_blade` and the construct loop only; the base
  loader, structures and contractors were traced only where the blade loop
  depends on them.
- No source, test, catalog, config or `lat.md/` file was modified; only the
  report files in this directory were overwritten.

## Ranking rationale

- EQ-C1 is Critical: it is a state/NAV money mint reachable from a 1-acre
  public call.
- BLF-H1 is High: an advertised capability (attachment-specific construct
  suitability/overload) is dead, and the attachment is optional where the job
  should require it.
- BLF-02/BLF-06 and BLF-03 are Medium: hidden-state / schema-parity drift and
  unevidenced economics.
- BLF-L1/L2 are Low: localized hint/doc drift.
