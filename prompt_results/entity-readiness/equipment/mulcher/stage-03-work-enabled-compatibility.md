# Stage 3: Work enabled and compatibility

Verdict: **Functional**.

Trace: `start_work_order` (`src/farmbench/tools/registry/scheduler.ts:336-363`)
with `operation:'mulch'`/`'terminate_cover'` → `createOperationWorkOrder`
(`src/farmbench/tools/registry-work-orders.ts`) → `configure_machine`
(`src/farmbench/tools/registry/machinery-configure.ts:225`) →
`checkMachineConfigure` (`src/farmbench/engine/machinery.ts:885`) →
`activate_work_order` (`src/farmbench/tools/registry-work-order-activation.ts`) →
`machineCapabilityVerdict` (`src/farmbench/engine/scheduler/machine-capability.ts:124`)
→ dispatch.

## Evidence matrix

| Claim | Source evidence | Observed | Class |
|---|---|---|---|
| Admits a 75 hp-class tractor with the 4.6 m mulcher | `machine-capability.ts:844-878`; `required_power_hp:75` | Under-75 hp → `IMPLEMENT_INCOMPATIBLE` with the hp reason | source-verified |
| Rejects unmatched power unit | mounted-operation gate `machine-capability.ts:1074-1096`; `mulch`/`terminate_cover` require the attachment capability | Bare tractor refused `NO_CAPABLE_EQUIPMENT`/`IMPLEMENT_INCOMPATIBLE` | source-verified |
| 0.5 h attach + 8 kph travel | `ATTACH_SWITCH_HOURS` `machinery.ts:814`; `SWITCH_TRAVEL_KMH` `819`; `FALLBACK_TRAVEL_SPEED_KMH` `835`; `machinery-configure.ts:622-640` | Matches | source-verified |
| Operator qualification and crew-hours bind or queue | activation operator gate; `operatorQualifiedForOperation` (`src/farmbench/engine/scheduler/index.ts`) | Bound if free, else queued with activation hint | source-verified |
| 8 ac/h capacity derived from width and rate factor | row `acres_per_hour:8` → `areaRateAcH`; `machineWorkRateFactor` multiplies productive hours (`scheduler/index.ts:1103-1106`) | Effective rate = 8 × condition factor × (1 − slip) | source-verified |
| No double-booking of a committed/leased-out/grounded/laid-up mulcher | `MACHINE_BUSY` `registry-work-order-activation.ts:1033-1048`; lease/laid-up/grounded refusals `machine-capability.ts:160-198` | Yes | source-verified |
