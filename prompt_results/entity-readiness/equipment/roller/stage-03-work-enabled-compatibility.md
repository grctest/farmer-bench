# Stage 3: Work enabled and compatibility

Verdict: **Functional**.

Trace: `start_work_order` (`src/farmbench/tools/registry/scheduler.ts:336-363`)
with `operation:'roll'` → `createOperationWorkOrder`
(`src/farmbench/tools/registry-work-orders.ts`) → `configure_machine`
(`src/farmbench/tools/registry/machinery-configure.ts:225`) →
`checkMachineConfigure` (`src/farmbench/engine/machinery.ts:885`) →
`activate_work_order` (`src/farmbench/tools/registry-work-order-activation.ts`) →
`machineCapabilityVerdict` (`src/farmbench/engine/scheduler/machine-capability.ts:124`)
→ dispatch.

## Evidence matrix

| Claim | Source evidence | Observed | Class |
|---|---|---|---|
| Admits a roller hitched to a compatible 75 hp-class tractor | `machine-capability.ts:844-878`; `required_power_hp:75` | Under-75 hp → `IMPLEMENT_INCOMPATIBLE` with the hp reason | source-verified |
| Rejects unmatched/missing power unit | mounted-operation gate `machine-capability.ts:1074-1096` (`roll` is in the mounted set) | Bare tractor refused | source-verified |
| Attach 0.5 h and travel 8 kph accrue | `ATTACH_SWITCH_HOURS` `machinery.ts:814`; `SWITCH_TRAVEL_KMH` `819`; `FALLBACK_TRAVEL_SPEED_KMH` `835`; `machinery-configure.ts:622-640` | Matches | source-verified |
| Operator qualification and crew-hours bound or queued | `activate_work_order` operator gate; `operatorQualifiedForOperation` (`src/farmbench/engine/scheduler/index.ts`) | Bound when available, queued otherwise with activation path | source-verified |
| 6.1 m width sets real field capacity | `working_width_m:6.1`; `planForZoneRequest` (`src/farmbench/tools/registry-work-order-zones.ts:235-261`) | Geometric ≈7.2 ac/h at 6 kph × 0.8 | source-verified (formula) |
| Cannot claim rolling while leased out/laid up/grounded/committed | lease-expired, laid-up and grounded refusals `machine-capability.ts:160-197`; `MACHINE_BUSY` `registry-work-order-activation.ts:1033-1048` | Yes | source-verified |
