# Stage 2 — Work enabled and compatibility — Row-crop tractor (150 hp)

Gate classification: **Fully functional** (F-EQ-03 documented).

## Evidence matrix

| Claim (label) | Source |
|---|---|
| source-verified: `transport_machine` and T2 power ceiling | `catalog/data/equipment.json`; `engine/machinery.ts#checkMachineConfigure:701` |
| source-verified: switch travel from catalog speed | `engine/machinery.ts#travelSpeedKphFor:663`; `tools/registry/machinery-configure.ts:241`; `registry-work-order-activation.ts:1455` |
| source-verified: field plan from implement/header catalog, 6 kph fallback | `tools/registry-work-orders.ts:734-747,277` |

## Trace

`configure_machine` and operation work orders are phase-gated. `checkMachineConfigure` compares 150 hp against implement `required_power_hp` and capabilities, refusing under-powered or over-tier attachments with `IMPLEMENT_INCOMPATIBLE`; 0.5 h per attach switch and 1 h per header switch are charged with switch km from `travelSpeedKphFor` (30 kph). Compatible implements bind to work orders that produce persisted crop/haul outcomes. F-EQ-03: field plans now derive implement/header catalog speed (6 kph fallback); the tractor's 30 kph governs switch travel only, which is the documented split. Evidence class: **source-verified**; no dispatcher probe.
