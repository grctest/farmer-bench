# Stage 2 — Work enabled and compatibility — Combine (used class 7)

**Stage verdict: Fully functional (source-verified).** Header crop scope, mismatch loss and persisted grain are live at settlement.

## Evidence matrix
| Claim | Source symbol | Label |
|---|---|---|
| `harvest`/`unload_grain`/`transport_machine`, 350 bu tank; configure binds header | `catalog/data/equipment.json`; `machinery.ts#checkMachineConfigure:701` | source-verified |
| Header crop scope admits only covering headers | `machinery.ts#headerCoversCrop:797` | source-verified |
| Mismatched header yields 18% `headerMismatchOutcome` loss | `engine/harvest.ts#headerMismatchOutcome:347` | source-verified |
| 1 h + 8 kph switch travel; matched header persists grain via `harvestToInventory` | `machinery.ts#travelSpeedKphFor:663`; `harvest.ts#harvestToInventory:547` | source-verified |

## Complete trace
- **Public tool/action + schema:** `configure_machine` (headerId/attachmentId), `start_work_order`/`activate_work_order` (`harvest_crop`), both provider-visible in the machinery/field-work domains.
- **Registration/availability:** one configure entry; `machine-capability.ts` binds header from `machine.configure.headerId` or `order.configuredHeaderId`.
- **Handler:** `configure_machine` persists header; activation rejects crop-scope mismatch with `enablingTool: configure_machine`.
- **Engine mutation:** `harvestToInventory` mints lot `L-<orderId>`; mismatch applies `headerMismatchOutcome` before grading.
- **Scheduler/Night:** progressed harvest ticks feed `applyCombineLoss` (`machinery-system.ts:1205`).
- **Persisted state/invariants:** `machine.configure.headerId`, lot inventory, `assertStateInvariants`.
- **Observation/alert:** status map publishes `headerId`/`configure`; rejection codes `CROP_SCOPE_MISMATCH`, `IMPLEMENT_INCOMPATIBLE`.
- **Ledger/NAV:** graded grain valued from persisted lot, caller cannot supply price.
- **Evidence class:** source-verified; see finding F-EQ-03 (Low) for the field-plan speed split.
