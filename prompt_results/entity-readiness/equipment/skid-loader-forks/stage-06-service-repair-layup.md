# Stage 6 — Service, repair and lay-up (`skid_loader_forks`)

**Stage verdict: Functional (source-verified; not runtime-probed).**

| Gate | Evidence |
|---|---|
| Tools | `schedule_maintenance` (`registry/machinery.ts:1630+`), repair paths (`registry/machinery-repair.ts`), `lay_up_machine`/`draw_machine_from_layup` (`registry/machinery-logistics.ts:1117+,1474+`). |
| Engine | 100 h (`machinery.ts:208`), 500 km (`:515`), `machineServiceOverdue` (`:603-611`), repair quote/downtime/parts delay (`:810-867`), `breakdownHazard` (`:266-276`), `coldStartFailureRisk` (`:1307-1313`). |
| Scheduler/Night | `runScheduledMaintenance` debits fee/resets clocks (`machinery-system.ts:1724+`); `applyMachineLayUp` charges 8,500¢ Nightly (`:1455,1541-1624`); lay-up blocks binding (`machine-capability.ts:489-503`). |
| State/invariants | Per-machine hours/km/outOfService/readyTick/partsStatus/laidUp; lay-up structure reference validated (`invariants.ts:577-589`). |
| Observation/alert | Status publishes service/km/parts/repair days/cold risk; alerts name `repair_machine`. |
| Ledger/NAV | Balanced service/repair postings; condition restored through `withRecomputedResale`. |
| Symbols | `machinery.ts#machineHoursUntilService/#repairQuoteCents/#coldStartFailureRisk`; `machinery-system.ts#runScheduledMaintenance/#applyMachineLayUp`. |

**Evidence matrix:** published intervals operate on the forks' own record — source-verified; repair quote live — source-verified (`dealerRepairQuoteCents` uses condition-scaled resale, `machinery.ts:875-885` — doc drift noted in findings); lay-up/cold-start — source-verified.

**Regressions:** positive — forks past 100 h are overdue and service resets them; negative — laid-up/grounded forks cannot be bound and the order pauses with an enabling tool.
