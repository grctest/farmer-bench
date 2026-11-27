# Stage 6 — Service, repair and lay-up (`skid_loader_blade`)

**Stage verdict: Functional (source-verified; not runtime-probed).**

| Gate | Evidence |
|---|---|
| Tools | `schedule_maintenance` (`registry/machinery.ts:1630+`), `repair_machine` express/yard/dealer (`registry/machinery-repair.ts`), `lay_up_machine` / `draw_machine_from_layup` (`registry/machinery-logistics.ts:1117+,1474+`). |
| Engine | 100 h service (`machinery.ts:208`), 500 km interval (`:515`), `machineServiceOverdue` (`:603-611`), `repairQuoteCents`/`repairDowntimeDays`/`repairPartsDelayDays` (`:810-867`), `breakdownHazard` (`:266-276`), `coldStartFailureRisk` (`:1307-1313`). |
| Scheduler/Night | `runScheduledMaintenance` debits the service fee and resets clocks (`machinery-system.ts:1724+`); `applyMachineLayUp` charges 8,500¢ and stamps `laidUp` (`:1455,1541-1624`); cold risk folded into breakdown probability (`:316-320,369-380`). |
| State/invariants | Per-machine hours/km/out-of-service/readyTick/partsStatus/laidUp; lay-up structure reference validated (`invariants.ts:577-589`). |
| Observation/alert | Status publishes hours/service/km/parts/repair days/lay-up/cold risk; alerts name `repair_machine`. |
| Ledger/NAV | Service/repair post balanced `repairs`/`cash`; repair restores condition through `withRecomputedResale`. |
| Symbols | `machinery.ts#machineHoursUntilService/#repairQuoteCents/#coldStartFailureRisk`; `machinery-system.ts#runScheduledMaintenance/#applyMachineLayUp`. |

**Evidence matrix:** 100 h/500 km clocks on the blade's own record — source-verified; live repair quote/parts delay — source-verified (quote uses condition-scaled resale basis via `dealerRepairQuoteCents`, `machinery.ts:875-885` — documentation-drift note in `findings-and-fixes.md`); lay-up and cold-start gate — source-verified.

**Regressions:** positive — a blade past 100 h is overdue and service resets; negative — a laid-up or grounded blade cannot be bound (`machine-capability.ts:489-503`) and its order pauses with an enabling tool.
