# Stage 2 — Capability and compatibility (mount, crop scope, headers/options)

**Stage verdict: Partially functional** — configure-time mount/scope gates are sound, but the work-order activation path still accepts a catalog-only header id with no owned, delivered fleet record (CH8-FLEET-RECORD, High).

Persona: seed `ch8-audit-seed-2026` (recorded, not executed), `standard`, 365-day horizon. Evidence class: **source-verified** unless marked **historical**; runtime behavior not re-probed.

## Evidence matrix

| Gate | Result | Evidence (file:symbol / lines) | Class |
|---|---|---|---|
| Combine-only mount enforced at configure | Pass | `engine/machinery.ts#checkMachineConfigure` 940–954: `headerMount === 'combine' && powerUnitKind !== undefined && !== 'combine'` → `IMPLEMENT_INCOMPATIBLE` "header requires combine mount" | source-verified |
| `headerCoversCrop` four true / six false | Pass | `engine/machinery.ts#headerCoversCrop` 984–989 literal `cropScope.includes(cropId)`; catalog scope `[corn, corn_early, sorghum, sunflower]` excludes `soybean/winter_wheat/oats/barley/canola/dry_bean` | source-verified |
| `corn_early` does not widen cover | Pass | `corn_early` is a literal scope member, not an alias expansion; `application-constraints.ts#headerCompatibilityForCrop` 1444–1463 uses literal `includes`; `drying.ts#grainHandlingCropIdFor` alias is handling-profile only | source-verified |
| ~1 h header switch charged | Pass | `machinery.ts#HEADER_SWITCH_HOURS = 1` (780); `checkMachineConfigure` 955–961 returns `switchHours`; `machinery-configure.ts` 746–749 stamps `switchHoursPending` on the bound order and 760–777 charges operator pay; `scheduler/index.ts` 1092–1101 debits it from field hours; `registry-work-order-activation.ts` 1124–1126 repeats the stamp | source-verified |
| Tool schema admits header / rejects wrong header | **Partial** | `configure_machine` and `activate_work_order` accept `headerId`/`header_id`; `configure_machine` refuses a non-header or out-of-scope header (machinery-configure.ts 309–342) and a non-combine power unit. But `activate_work_order`'s `headerId` is catalog-only (CH8-FLEET-RECORD) | source-verified |
| Owned, delivered fleet record required | **Fail (High)** | `registry-work-order-activation.ts#resolveMachineBinding` 1388–1396 uses `machines?.find(entry => entry.id === headerArg)` with no fleet check; the sibling `attachmentId` branch 1305–1317 does check. Caller at 269 | source-verified |
| 8 kph / 6.1 m reach capacity math | Pass | `tools/registry-work-orders.ts` 650–689 resolves the header catalog row into `implementWidthM: 6.1`, `speedKmh: 8` (fallback `COMBINE_SETTING_WINDOWS.maxGroundSpeedKph`); `engine/crop-operations.ts#machinePhysicsForOrder` 384 | source-verified |
| Factory options / power gate | Pass | `resolveFactoryOptions` validated in `machinery-configure.ts` 401–433; `checkMachineConfigure` power/capability gates 913–939; loader overload gate 896–912 | source-verified |

## End-to-end trace

1. **Public tool / schema.** `configure_machine` (machinery domain, phase M/A/E) accepts `machineId`, `headerId`/`header_id`, `cropId`, `attachmentId`, `operation`, options; `activate_work_order` accepts an optional `headerId`/`header_id` at bind time. `input-schema-fallbacks.ts:379` documents `registry-work-order-harvest.ts stringArgAny(headerId, header_id, header)` so snake_case aliases normalize. **Class:** source-verified.
2. **Registration / availability.** `tools/registry.ts#TOOL_REGISTRY`, `#availableToolsForState` (1054–1088), `tools/registry/machinery-configure.ts#configureMachineToolEntry` order 148; activation tool registered in the work-order group. No shadow duplicate. **Class:** source-verified.
3. **Handler.** `configureMachineToolEntry.invoke` resolves the header through `resolveFleetBinding` (288–294), requires `kind === 'header'` (309–323), checks `headerCoversCrop` against `cropArg` (327–342), and calls `checkMachineConfigure` with `headerMount`/`powerUnitKind` (348–379). Activation calls `resolveMachineBinding` (269) which does **not** apply `resolveFleetBinding` to the header (CH8-FLEET-RECORD). **Class:** source-verified.
4. **Engine mutation.** On a successful configure, the machine's `headerId`/`configure.headerId` is stamped, `switchHoursPending` and `totalDistanceKm/remainingDistanceKm` are updated on the bound order, and worker pay accrues for the switch. Dispatcher refuses a non-ok `check` with no state change. **Class:** source-verified.
5. **Scheduler / Night caller.** `scheduler/index.ts` debits `switchHoursPending` from the order's field hours; `scheduler/machine-capability.ts#machineCapabilityVerdict` and `machineGrounded` re-check the bound machine at activation; `headerCoversCrop` is consulted at lines 95, 545, 946. **Class:** source-verified.
6. **Invariants.** `state/invariants.ts#assertStateInvariants` 933–961 requires an active/reserved order to bind a machine and operator; it does not verify the header id resolves to an owned fleet unit (CH8-INVARIANT-GROUNDED, Low). **Class:** source-verified.
7. **Observation.** Configure result publishes `headerId`, `headerChanged`, `switchHours`, `switchKm`, `headerCoversCrop: true` when a crop is named (807–830); `get_observation` exposes the machine's configured header. **Class:** source-verified.
8. **Ledger / NAV.** No cash moves on configure; only operator pay accrual for the switch hour (760–777) and order hour accounting. The header's NAV remains its own `resaleValueCents` in the fleet. **Class:** source-verified.

## Resolved since prior audit

- **CH8-FLEET-RECORD (configure half)**: resolved in `machinery-configure.ts#resolveFleetBinding` (46–141) — unknown/out-of-service/grounded/laid-up/undelivered/overdue units are refused with explicit codes and `enablingTool`. The **activation half remains open** and is re-reported.
- **The "8 kph-inferred" caveat**: resolved — the catalog publishes `working_speed_kph: 8` and `registry-work-orders.ts:674–680` reads it into capacity.

## Findings

- **CH8-FLEET-RECORD** (High, Open) — activation path binds a catalog-only header. Fix: route `headerArg` through `resolveFleetBinding` in `registry-work-order-activation.ts#resolveMachineBinding`.

## Verdict rationale

"Excluded/Executed/Effective" gates pass at configure; "Reachable" fails on the live activation path because no owned, delivered fleet record is required for a header. Hence Partially functional. No runtime probe was performed.

Back to the [pack index](README.md).
