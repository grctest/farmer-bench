# Gate 1 — Triggerable and reachable

**Verdict: Pass (source-verified).**

| Field | Evidence |
|---|---|
| Public tool / schema | `schedule_work_order` for `weed`/`stone_pick`, `calibrate_equipment`, `clean_implement`, `repair_machine`, `lay_up_machine`, `manage_shop`, sell/buy machine |
| Registration / availability | `workOrders`, `machinery-logistics` (`calibrateToolEntry`, `cleanImplementToolEntry`), `machinery-repair` (`repairToolEntries`) |
| Handler | `applyFieldOperationCompletion` (`crop-operations.ts`) → `applyCropWorkOrderCompletion` (`crop-completion.ts`) |
| Engine mutation | weed `:1678,1694`; stone `:1926`; zone `zone-commit.ts:147-165` |
| Scheduler / Night caller | `scheduler/index.ts:253` `stone_pick: 'machine_operator'` |
| Persisted state | `field.weedSeedbank`, `field.stoneLoad`, `field.sprayDamage`, resistance stamps, machine condition/hours |
| Observation / alert | `weedManagementAlerts` (`observe-alerts.ts`), `get_machinery_status`, `get_upkeep` |
| Recovery action | re-pass, treatment, calibration, repair, replacement |
| Buyer / disposal gate | harvest dockage; machine resale |
| Ledger / NAV | treatment/repair/crop sale |
| Exact source symbol | `applyFieldOperationCompletion`, `weedToolForOrder` |
| Evidence class | source-verified |

Skipped, delayed, mistimed, wet/frozen (for weed; stone lacks it — F13-1) and breakdown cases are reachable through public work orders and Night maintenance.
