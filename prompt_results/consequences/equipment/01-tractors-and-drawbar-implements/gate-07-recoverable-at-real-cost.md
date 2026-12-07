# Gate 7 — Recoverable at real cost

## Trace tuple

| Field | Value |
|---|---|
| Public tool/action | `repair_machine`, `schedule_maintenance`, `calibrate_equipment`, `draw_machine_from_layup`, `refuel`; shop `manage_shop` |
| Engine symbols | `[[src/farmbench/engine/machinery.ts#repairMachine]]`, `[[src/farmbench/engine/machinery.ts#applyIdempotentRepair]]`, `[[src/farmbench/engine/machinery.ts#repairCompletionKey]]`, `[[src/farmbench/engine/shop.ts#openRepairJob]]`, `[[src/farmbench/engine/shop.ts#completeRepairJob]]`, `[[src/farmbench/engine/machinery-system.ts#completeReadyRepairs]]` |
| Persisted state | condition gain, `lastRepairKey`/`lastRepairTick`, `outOfService` cleared after `readyTick` |
| Ledger settlement | `repairs` debit / `cash` credit for service and shop jobs; repair idempotency key prevents double post. |
| Evidence class | source-verified |

## Assessment

Passes on idempotency: `applyIdempotentRepair` returns unchanged on a duplicate
key, and fire/spill losses use once-keys (`machine-fire-loss:<event>`,
`spill-cleanup:<machine>:<onset>`).

Economic deviation (FB-EQ01-01): `runScheduledMaintenance` calls
`repairMachine(machine, 100 - machine.condition, 0)` and posts
`machineMaintenanceCostCents` (= 2% of value + 12,000c). That fully restores
condition to 100 at a flat quote, typically below the proportional
`repairQuoteCents` path, and it runs automatically at Night when overdue.
