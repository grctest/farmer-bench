# Stage 5 — Pivot C: exit or re-scope

Stage verdict: Partially functional — exit tools register and deactivate domains, but `retire_enterprise` drops livestock without settling linked inventory/work orders/contracts.

## Scope

`cancel_work_order`, `terminate_crop`, `terminate_intercrop`, `terminate_land_enterprise`, `fire_worker`, `sell_machine`, `retire_enterprise`; sunk costs, wages, lease obligations, asset disposal, crop/lot effects, and domain deactivation.

## Evidence chain

| Gate | Evidence | Label |
|---|---|---|
| Registry entry + phase | `src/farmbench/tools/registry/scheduler.ts#schedulerToolEntries`, `src/farmbench/tools/registry/field-work.ts#fieldWorkToolEntries`, `src/farmbench/tools/registry/intercropping.ts#intercroppingToolEntries`, `src/farmbench/tools/registry/land-enterprises.ts#landEnterpriseToolEntries`, `src/farmbench/tools/registry/labor.ts#laborToolEntries`, `src/farmbench/tools/registry/machinery.ts#machineryToolEntries`, `src/farmbench/tools/registry/diversification.ts#diversificationToolEntries` | source-verified |
| Provider schema / fallback / aliases | `target`/`enterpriseId` aliases via `src/farmbench/tools/input-schema-fallbacks.ts#TOOL_ARG_KEYS_BY_NAME` | source-verified |
| Dispatcher validation | `src/farmbench/runner/dispatcher.ts#invokeToolCore`; bankruptcy and phase gates | source-verified |
| Handler | `retire_enterprise` branches by target: livestock sets `livestock: []`; apiary clears seams and marks contracts settled; energy settles decommission liability via payable/cash | source-verified |
| Engine mutation | `src/farmbench/engine/land-enterprises.ts#sweepExpiredLandEnterprises`, `#LAND_EARLY_EXIT_CLAWBACK`; `src/farmbench/engine/labor.ts` firing; `src/farmbench/engine/equipment-acquisition.ts#sellMachine`; `src/farmbench/engine/active-domains.ts#activeDomains` deactivates after removal | source-verified |
| Scheduler / Night caller | `src/farmbench/engine/scheduler/carry-over.ts#applyResumeCancel`; `src/farmbench/engine/finance/obligations-night.ts` continues wages/rent until termination | source-verified |
| Persisted state / invariants | `src/farmbench/engine/state/invariants.ts#assertStateInvariants`; land-enterprise clawback bounds | source-verified |
| Observation | status tools reflect removed domains and sunk costs | source-verified |
| Ledger / NAV / scoring | `sellMachine` posts cash; `retire_enterprise energy` posts decommission payable; livestock removal does not post proceeds | source-verified |

## Positive path

`terminate_crop`, `fire_worker`, `sell_machine`, and `terminate_land_enterprise` settle or remove their seam with priced consequences; `activeDomains` drops the domain after state removal.

## Negative / guard path

`retire_enterprise livestock` returns `OK` but only empties `state.livestock`; no herd-linked inventory lots, work orders, or contracts are settled and no cash is posted, leaving orphaned records and an unpriced write-off. `retire_enterprise apiary` marks pollination contracts `settled` with zero delivered colonies without posting any booking-fee cash, unlike the live pollination settlement path.

## Source citations

- `src/farmbench/tools/registry/diversification.ts#diversificationToolEntries` (`retire_enterprise`)
- `src/farmbench/engine/land-enterprises.ts#sweepExpiredLandEnterprises`
- `src/farmbench/engine/equipment-acquisition.ts#sellMachine`
- `src/farmbench/engine/active-domains.ts#activeDomains`

## Findings

- **F15-02 (Medium)** — `src/farmbench/tools/registry/diversification.ts#diversificationToolEntries` `retire_enterprise` drops enterprises without full settlement. See findings-and-fixes.md.
