# Stage 2 — Work enabled and compatibility — Row-crop tractor (300 hp)

Gate classification: **Fully functional** (F-EQ-03 documented).

## Evidence matrix

| Claim (label) | Source |
|---|---|
| source-verified: `transport_machine` and T3 power ceiling | `catalog/data/equipment.json`; `engine/machinery.ts#checkMachineConfigure:701` |
| source-verified: switch travel from catalog speed | `engine/machinery.ts#travelSpeedKphFor:663`; `tools/registry/machinery-configure.ts:241`; `registry-work-order-activation.ts:1455` |
| source-verified: field plan from implement/header catalog, 6 kph fallback | `tools/registry-work-orders.ts:734-747,277` |

## Trace

`checkMachineConfigure` compares 300 hp against implement `required_power_hp`/capabilities, refusing mismatched or over-tier attachments with `IMPLEMENT_INCOMPATIBLE`; attach 0.5 h and header 1 h switches use switch km from `travelSpeedKphFor` (30 kph). A compatible implement binds to a work order with persisted crop/haul outcomes; a T1/T2 implement is accepted when its power requirement is met. F-EQ-03: field plans derive implement/header catalog speed (6 kph fallback); the tractor's 30 kph governs switch travel only. Evidence class: **source-verified**; no dispatcher probe.
