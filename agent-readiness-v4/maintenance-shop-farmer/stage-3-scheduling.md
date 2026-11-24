# Stage 3 — Scheduling (v4)

## Intended behavior

`prompts/45` §3.3 requires service-interval and inspection due work listed before failure, lay-up notices, and upkeep deferral with visible consequences.

## Current state

**Works (MSH-03/MSH-04/MSH-07 headline fixed).** `maintenanceDue` (`src/farmbench/engine/shop.ts:189-217`) lists machines past service and infrastructure inspections; `shopAlerts` adds `shop:due:`/`shop:ready:` plus a `shop:service-due` alert naming `schedule_maintenance` (`:365-410`). A shop repair with `kind:'service'` resets `lastServiceEngineHours` (`:275-289,345-349`), and `runScheduledMaintenance` (`src/farmbench/engine/machinery-system.ts:1102-1158`) now prices from the full-condition basis and resets service hours. Standard-seed lay-up is reachable via the public `lay_up_machine` tool (`src/farmbench/tools/registry/machinery-logistics.ts:684-748`), so `MACHINE_LAY_UP_NOTICE` can appear outside `realism_v1`.

**Broken/missing.** MSH-06 still-open: `get_upkeep` returns only `reserveCents` in standard (`src/farmbench/tools/registry/finance.ts:712-717`) and `machineryLedgerDebtPoints` returns 0 (`machinery-system.ts:918-922`), so upkeep deferral is cosmetic by default. MSH-07 residual: `applyMachineOdometer` (`:936-938`) remains `realism_v1`-only. Source-verified, runtime not re-probed for lay-up/upkeep.

## Fix

Publish standard upkeep items/debt and either wire debt into the hazard path or document deferral as cosmetic; make odometer opt-in in standard.

## Verdict

Service scheduling is now real and priced correctly; upkeep visibility in the default ruleset remains the open seam.
