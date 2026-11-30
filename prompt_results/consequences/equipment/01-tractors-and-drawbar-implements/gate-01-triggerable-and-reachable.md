# Gate 1 — Triggerable and reachable (tractors and drawbar implements)

Omission, delay, overload, wrong configuration, contamination, weather exposure and failure for all six assets are reachable through public tools, work orders and Night paths.

| Trace item | Evidence | Source symbol / state |
|---|---|---|
| Public tool/action | Till work orders bind tractor plus till implement; wrong pairing rejected | `src/farmbench/tools/registry/machinery-configure.ts#configureMachineToolEntry`, `IMPLEMENT_INCOMPATIBLE` in `src/farmbench/core/errors.ts` |
| Registration/availability | Capability mismatch raises before binding; lay-up blocks dispatch | `src/farmbench/engine/application-constraints.ts#constructAttachmentGate`, `src/farmbench/tools/registry/machinery-logistics.ts` lay-up gate (`laidUp`, `layUpYearIndex`) |
| Handler | Configure validates power/capability/header scope; factory options resolved | `src/farmbench/engine/machinery.ts#checkMachineConfigure`, `#resolveFactoryOptions`, `#factoryOptionCapabilityMismatch` |
| Engine mutation | Wear accrues per working hour; breakdown rolled per hazard | `src/farmbench/engine/machinery.ts#applyMachineWear`, `#rollBreakdown`, `#breakdownHazard` |
| Scheduler/Night caller | Night system rolls fire, settles fire/spill, applies calibration/combine loss | `src/farmbench/engine/machinery-system.ts#createMachinerySystem`, `#rollMachineFireIgnition` (local), `#settleMachineFireLoss`, `#settleMachineSpills` |
| Persisted state | Condition, hours, odometer, fuel, calibration ordinals, fouling, lay-up stamps | `MachineState` via `src/farmbench/catalog/equipment.ts#MachineSchema`; `TILL_SETTINGS_DEFAULTS` in `src/farmbench/engine/state/foundation-seams.ts` |
| Observation/alert | Cold-start risk and exposure surfaced before dispatch | `src/farmbench/engine/machinery.ts#coldStartFailureRisk`, `#machineColdExposureLossPct` |
| Recovery action | Service, calibration, cleaning, repair, lay-up/draw, custom hire all public | `src/farmbench/tools/registry/machinery-logistics.ts#calibrateToolEntry`, `#cleanImplementToolEntry`, `quoteCustomHireReplacement` in `src/farmbench/engine/shop.ts` |
| Buyer/disposal gate | Incompatible pairing refused at activation with explicit code | `src/farmbench/tools/registry/work-order-planning.ts` activation path, `IMPLEMENT_INCOMPATIBLE` |
| Ledger/NAV settlement | Hire window and repair post through ledger/scoring | `src/farmbench/engine/scheduler/work-orders.ts#customHireWindowAvailable`, `src/farmbench/engine/scoring.ts#computeNav` |

Verdict: Holds.
Evidence class: source-verified.
