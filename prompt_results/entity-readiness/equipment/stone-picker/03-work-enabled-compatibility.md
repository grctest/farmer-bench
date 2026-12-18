# Stage 3: Work enabled and compatibility

**Stage verdict: Partially functional.** Evidence class **source-verified**; no runtime probe. `stone_pick` is a real work order with qualified power/operator binding, but the picker's own condition does not scale the rate (ST-RATE-IMPLEMENT).

## Evidence matrix

| Gate | Status | Evidence |
|---|---|---|
| Exposed | PASS | `stone_pick` in `EQUIPMENT_OPERATIONS` and `WORK_ORDER_OPERATIONS`; `configure_machine`, `start_work_order` registered |
| Reachable | PASS | ceiling/fuel/power/operator gates state-derived; refusal codes name enabling tools |
| Executed | PASS | activation binds tractor + picker, scheduler advances and completes; Night machinery pass applies wear |
| Effective | PARTIAL | field stone load falls; rate scales by tractor condition but not picker condition |
| Observable and recoverable | PASS | capability verdicts, capacity truth view, notices with enabling tools |
| Settled and durable | PASS | work order status/progress persisted; invariants after invoke/tick |
| Repeatable and economical | PARTIAL | re-binding works; worn picker under-charged in rate → ST-RATE-IMPLEMENT |

## Complete trace

- **Public tools/schema:** `create_work_order`/`start_work_order` family in `tools/registry-work-orders.ts#createOperationWorkOrder` (operation `stone_pick`, capacity plan lines 575–714, order build lines 1183–1289), `tools/registry-work-order-activation.ts#activateOperationWorkOrder`, `tools/registry/machinery-configure.ts#configureMachineToolEntry` (line 145). `cellM`/`zones` accepted for zoned orders (lines 1183–1189).
- **Registration/availability:** `TOOL_REGISTRY`/`providerVisibleTools` admit all three; machinery domain active; `SPECIALTY_FOR_OPERATION['stone_pick'] = 'machine_operator'` (`scheduler/index.ts` line 260); hired hands must clear field-work skill and the specialty floor (`scheduler/index.ts` lines 323–355), owner exempt.
- **Handler/gates:**
  - `createOperationWorkOrder`: `BELOW_STONE_CEILING` refuses when `stoneLoad = field.stoneLoad ?? 0 ≤ stoneCeilingByCrop(cropId)` (lines 951–963); capacity uses catalog `acres_per_hour = 3` as published rate (lines 696–707) rather than caller geometry (echoed in `ignoredArgs`).
  - `activateOperationWorkOrder`: machine refusals for out-of-service/grounded/undelivered (lines 199–226), attachment resolved and gated for grounded/laid-up/unknown (lines 1297–1378), operator existence/skill/specialty/PPE gates (lines 273–523), pre-flight fuel gate with `enablingTool: 'refuel'` (lines 961–996), busy machine/operator checks (lines 1022–1038).
  - `machineCapabilityVerdict` (`scheduler/machine-capability.ts`): refuses a bare tractor for mounted ops (lines 565–589), refuses a tractor-mounted implement powering its own order (lines 592–610), verifies the attachment's `stone_pick` capability and 75 hp requirement (lines 764–799), and refuses laid-up/lease-expired units (lines 399–420). `COLD_START_REFUSED` applies to fuelled power units with summer diesel (lines 270–288).
  - `configureMachineToolEntry`/`checkMachineConfigure` (`machinery.ts` line 849): rejects hp shortfall and capability mismatch (lines 913–939); on change, charges `ATTACH_SWITCH_HOURS = 0.5` (line 778) and switch km at `SWITCH_TRAVEL_KMH = 8` (line 783), posted to the bound order (configure handler lines 726–760). Travel speed for this picker falls back to 8 kph because catalog `working_speed_kph` is null (`travelSpeedKphFor`, line 807).
- **Scheduler/Night caller:** `createSchedulerSystem` (`scheduler/index.ts`) computes `productiveHours = hours × machineWorkRateFactor(machine.condition) × (attachment factor if `till`/`weed`) × (1 − slip)` (lines 1109–1115), advances the order, posts fuel/wear, and on completion calls `applyFieldOperationCompletion` (`crop-operations.ts`) unless a zoned committable op was already applied per zone (lines 2583–2622). Night machinery pass pauses orders on grounding/breakdown/dry/frozen with notices (lines 531–661).
- **Persisted state/invariants:** `workOrders[].machineId`, `configuredAttachmentId`, progress/acres, operator binding; ledger cost postings; invariants after invoke and tick.
- **Observation/alert:** `capacityTruthView#governingConstraintForWorkOrder` reports "implement-governed … ac/h; the tractor supplies power only" (`capacity.ts` lines 996–1010); `get_machinery_status` shows `grounded`, `dueInHours`, `laidUp`, `readyTick`.
- **Ledger/NAV settlement:** no NAV change from configuration; attach switch hours are charged to the order's owner/crew hours, not cash.

## Entity-specific checks

- `checkMachineConfigure` admits a 75 hp tractor with the 2.4 m picker and rejects an unmatched (<75 hp) unit — **PASS** (lines 918–926; opening `utility_tractor_75` is exactly 75 hp).
- 0.5 h attach and 8 kph travel accrue against the order — **PASS** (constants + configure handler).
- Operator qualification, crew hours and skill bind or queue with an actionable path — **PASS** (activation gates + capacity reserve).
- 3 ac/h is the published catalog rate; `machineWorkRateFactor` scales the power unit and, for `till`/`weed`, the attachment — **PARTIAL**: for `stone_pick` the picker's condition never reaches the factor (ST-RATE-IMPLEMENT); effective opening-season rate with tractor at 65 ≈ 3 × 0.883 ≈ 2.65 ac/h.
- Committed/leased-out/grounded/laid-up picker cannot be double-booked — **PASS** (`resolveFleetBinding` lines 61–139, `machineCapabilityVerdict`, activation busy checks).

## Findings

- [ST-RATE-IMPLEMENT](findings-and-fixes.md#st-rate-implement--a-worn-stone-picker-does-not-scale-its-own-3-ach-work-rate) — Medium.

## Resolved since prior audit

- `COMMON-03` alias handling, post-call invariants and the `BELOW_STONE_CEILING` refusal are all present in current source (`registry.ts`, `dispatcher.ts` line 1620, `registry-work-orders.ts` lines 951–963) — no re-report.

Back to the [pack index](README.md).
