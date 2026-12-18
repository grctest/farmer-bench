# Stage 3: Configuration and mount

**Stage verdict: Partially functional** — evidence class **source-verified**. No runtime probe was performed.

## Evidence matrix

| Gate | Status | Evidence |
|---|---|---|
| Exposed | PASS | `configure_machine` (order 47.5, phase `M/A/E`), one registry entry, generated/hand-written schema admits `attachmentId`/`attachment_id`, `subTask`/`sub_task`, `actualLoadT`, `misuseOverride` |
| Reachable | PASS | `resolveFleetBinding` admits any owned, delivered, serviceable, non-laid-up machine; the bucket is `self_propelled` with `required_power_hp: null` |
| Executed | PASS | `checkMachineConfigure` returns 0.5 h switch / 4 km switch travel and stamps `attachmentId` on the machine |
| Effective | PARTIAL | Configure-time suitability/overload gate is live; the same gate at work-order activation has no `subTask` writer (finding SLB-GATES-DEAD) |
| Observable and recoverable | PASS | `WRONG_ATTACHMENT`, `LOADER_OVERLOAD`, `UNKNOWN_MACHINE`, `DUE_SERVICE` etc. with named enabling tools; `plannedOnly: true` when no order is bound |
| Settled and durable | PASS | Switch hours charged to a bound order / reported as preview; invariant check after invoke |
| Repeatable and economical | NOT VERIFIED | No fixed-seed run executed |

## Complete trace

- **Public tool/action & schema:** `configure_machine`, domain `machinery`, action `configure`, phase `M/A/E`, `src/farmbench/tools/registry/machinery-configure.ts#configureMachineToolEntry` (145–859). Fallback keys `attachmentKind`, `requiredAttachmentId` and `subTask` admitted (`src/farmbench/tools/input-schema-fallbacks.ts` 1173–1176; JSON tool table `start_work_order`).
- **Registration & availability predicate:** spread into `machineryToolEntries` (`src/farmbench/tools/registry/machinery.ts#machineryToolEntries` line 1677) and assembled once in `TOOL_REGISTRY`; no availability predicate beyond phase/domain admission.
- **Handler:** `resolveFleetBinding` (46–141) → `checkMachineConfigure` (348–379) → refusal at 380–386 → stamp at 645–688 → switch charging at 718–781 → result at 794–855.
- **Engine mutation:** `src/farmbench/engine/machinery.ts#checkMachineConfigure` (849–981) calls `src/farmbench/engine/application-constraints.ts#constructAttachmentGate` (2001–2036); `withRecomputedResale` (561) keeps NAV consistent when factory options are priced.
- **Scheduler/Night caller:** switch hours/distance are written to the bound active/reserved/paused work order (739–751); no Night system required for configuration.
- **Persisted state & invariants:** `machine.attachmentId`, `machine.configure.attachmentId`, `order.switchHoursPending`, `order.totalDistanceKm`, `order.remainingDistanceKm`; `src/farmbench/engine/state/invariants.ts#assertStateInvariants` checks machine/work-order references and unique ids.
- **Observation/alert:** result fields `attachChanged`, `headerChanged`, `switchHours`, `switchKm`, `preWorkQuote`, `loaderMisuse` with `enablingTool: 'configure_machine'` (828–854); `get_machinery_status` publishes `attachmentId` and `configure` (793–795).
- **Ledger/NAV settlement:** factory-option price posts `equipment`/`cash` once (697–715); switch labour accrues through `updateWorkerDay` (763–778); no cash posts for a pure attachment bind.
- **Exact source symbols:** `src/farmbench/engine/machinery.ts#ATTACH_SWITCH_HOURS` (778 = 0.5), `#SWITCH_TRAVEL_KMH` (783 = 8), `#checkMachineConfigure` (849), `#travelSpeedKphFor` (807); `src/farmbench/engine/application-constraints.ts#ATTACHMENT_CONSTRUCT_SUITABILITY` (1972, bucket at 1975), `#CONSTRUCT_MISUSE_HOURS_UPLIFT_PCT` (1991 = 0.25).

## Entity-specific checks (prompt section 3, stage 3)

- **0.5 h switch time / 8 kph switch travel, source-verified:** `checkMachineConfigure` computes `switchHours = 0.5` on an attachment change (959–961) and `switchKm = round(0.5 × 8 × 100)/100 = 4` (965–974); the catalog bucket has no `working_speed_kph`, so `travelSpeedKphFor` returns `FALLBACK_TRAVEL_SPEED_KMH = 8` (807–818). Configure result echoes both.
- **Self-propelled, no separate power requirement, source-verified:** catalog `mount: "self_propelled"`, `required_power_hp: null` (`equipment.json` 445–447). `checkMachineConfigure` power gate is skipped when `requiredPowerHp` is null (913–927); `resolveFleetBinding` requires only an owned, delivered, serviceable bucket.
- **Mismatched job refused with an actionable path, source-verified:** `constructAttachmentGate` refuses `skid_loader_bucket` for the blade-only `grade` sub-task with code `WRONG_ATTACHMENT` and a `reason` naming suitable tasks (`application-constraints.ts` 2008–2016); the configure handler returns that code with `reason` (380–386), and the activation path returns `enablingTool: 'configure_machine'` (`src/farmbench/engine/scheduler/machine-capability.ts` 457–470). `requiredAttachmentId`/`attachmentKind` exact-match gates at activation (385–424) return `enablingTool: 'configure_machine'` / `'buy_machine'`.
- **Configure-before-bind, source-verified:** the description at 152–153 explicitly allows configuring a single-capability attachment before a work order is bound. With no bound order, `operationArg` is undefined (213–217), `checkMachineConfigure` sees no `subTask`, returns `ok: true` (962–980), and the result carries `plannedOnly: true` (852–854). No refusal exists in the handler.

## Resolved since prior audit (do not re-report as open)

- **SLB-02 / SLB-CONFIGURE-BEFORE-BIND** ("configure-before-bind refused"): **resolved source-verified in current source** despite the prompt's caveat that it "remains Medium". The current `configure_machine` description (line 153) and the `plannedOnly` branch (852–854) prove the earlier plan-then-bind order is now accepted. `resolveFleetBinding` still requires ownership (46–60), so configuring an unowned attachment remains refused with `UNKNOWN_MACHINE`/`enablingTool: 'buy_machine'`. This finding is NOT carried as open.
- **SLB-01** ("attachment selectors reach the construct gate", formerly High): **resolved source-verified** — `requiredAttachmentId`/`attachmentKind` are read in `createOperationWorkOrder` (`src/farmbench/tools/registry-work-orders.ts` 881–894), advertised by `start_work_order` (`src/farmbench/tools/registry/scheduler.ts` 348–367) and enforced in `#machineCapabilityVerdict` (385–424).

## Findings

- **SLB-GATES-DEAD (Medium, open)** — `constructEffect.subTask` has no writer, so the activation-time suitability/overload/operator-safety block in `#machineCapabilityVerdict` (435–519) never runs, and `loaderOverloadWearUpliftPct` has no live settlement caller. Fix and regression scenarios in [findings-and-fixes.md](findings-and-fixes.md).

Back to the [pack index](README.md).
