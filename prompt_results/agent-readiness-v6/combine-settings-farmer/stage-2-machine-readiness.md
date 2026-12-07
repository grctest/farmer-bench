# Stage 2 — Machine readiness

Tools: `schedule_maintenance` (`E`), `repair_machine` (`M/A/E`),
`manage_shop` (`M/A/E`), `calibrate_equipment` (`M/A/E`), `refuel` (`M/A/E`).

## Evidence matrix

| Gate | Result | Evidence class | Symbol / file:line |
| --- | --- | --- | --- |
| Exposed | Pass | source-verified | `src/farmbench/tools/registry/machinery.ts:1584`; `.../machinery-repair.ts:47`; `.../shop.ts:27`; `.../machinery-logistics.ts:113,764` |
| Reachable | Pass | source-verified | phase `M/A/E` (harvest runs in those phases); machines owned at opening |
| Executed | Pass | source-verified | handlers call `repairMachine`, `orderParts`/`openRepairJob`, calibration and `refuelTank` |
| Effective | Pass | source-verified | `applyMachineWear`/`repairMachine` `src/farmbench/engine/machinery.ts`; `completeRepairJob` `src/farmbench/engine/shop.ts` |
| Observable | Pass | source-verified | `get_machinery_status`; `maintenanceDue` `src/farmbench/engine/shop.ts` |
| Settled/durable | Pass | source-verified | repair/parts post to ledger via once-key guards; `readyTick`/`outOfService` persist |
| Repeatable | Pass | source-verified | repair path is idempotent via ledger once keys |

## Trace

- Registration: one entry per tool (grep above).
- Handler → engine: `repair_machine` → `repairMachine`; `manage_shop` →
  `openRepairJob`/`completeRepairJob`; `refuel` → `refuelTank`.
- Scheduler/Night: `createMachinerySystem` `src/farmbench/engine/machinery-system.ts`
  runs the fleet/wear/fire pass; `applyDeliveryNotices` publishes lead-time notices.
- Persisted state: condition, `readyTick`, `outOfService`, parts status,
  `combineSettings`, `rockTrap`.
- Observation: status tools + `MACHINE_DELIVERED`/lay-up notices.
- Ledger: repair/spill/leak postings are once-keyed
  (`src/farmbench/engine/ledger.ts#postOnceKeyedLedgerEntry`).
- NAV: machine resale/`fullConditionValueCents` feeds `computeNav`
  `src/farmbench/engine/scoring.ts`.
- Source symbols: `src/farmbench/engine/machinery.ts#repairMachine`,
  `src/farmbench/engine/shop.ts#completeRepairJob`.

Stage verdict: **fully functional** (source-verified; runtime not re-probed).
