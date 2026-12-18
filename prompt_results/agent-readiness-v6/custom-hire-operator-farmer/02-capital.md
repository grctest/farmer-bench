# Stage 2 — Capital (machinery, fuel, maintenance, repair, shop)

> **Audit configuration.** `rulesetId = realism_v1` · opening scenario `standard` (`CANONICAL_OPENING_ID`) · horizon 365 days / 1,460 ticks · **seed: none executed** in this source-only audit (fixed settings fallback `'1'`). No tests, full check chain, dispatcher probe or live model provider were run.

Persona: the operator assembling and keeping a working fleet. The persona starts with the catalog starting fleet (10 units, including `combine_class7`, `row_crop_tractor_150`, `planter_8row`, `grain_truck_25t`, `sprayer_pull_60ft`), 10,000,000¢ cash and a yard diesel lot.

## Gate verdicts

| Gate | Verdict | Basis |
| --- | --- | --- |
| Exposed | **Pass** | `buy_machine`, `lease_machine`, `refuel`, `schedule_maintenance`, `repair_machine`, `manage_shop` are each registered once. |
| Reachable | **Pass with gates** | All reachable from the opening; T2/T3 acquisition requires `equipment_training` via an employed worker or exam (`machineTierAllowedFor`, equipment-acquisition.ts 33), and shop work requires ordered parts and bay hours. |
| Executed | **Pass** | Handlers perform real ledger and machinery mutations; maintenance executes at Night (`machinery-system.ts` line 673 `runScheduledMaintenance`). |
| Effective | **Pass with caveats** | Wear, fuel, downtime and repairs are real; `manage_shop upgrade` is free, and shop repairs do not capture paused orders. |
| Observable / recoverable | **Partial** | Refusals carry enabling tools and quotes; a shop repair's paused work orders are not auto-resumed (manual `activate_work_order` remains). |
| Settled / durable | **Pass** | Ledger postings are balanced and cash is recomputed from the journal; machine state persists with invariants. |
| Repeatable / economical | **Pass technically**; economics covered in Stage 7. |

## Evidence matrix

| Tool / action | Exact schema | Registration & availability predicate | Handler | Engine mutation | Scheduler/Night caller | Persisted state & invariants | Observation / alert | Ledger / NAV | Exact source symbol | Evidence class |
| --- | --- | --- | --- | --- | --- | --- | --- | --- | --- | --- |
| `buy_machine` | Generated fallback (`equipmentId`, `used`, `financed`, `options`, `recommendationId`, …). | `machineryToolEntries` order 44, phase `M/A/E`. Gates: catalog id, `machineTierAllowedFor`, used availability, options, lead-time window, lifting window, owner-hours ≤ 16/day, financing limit, cash, duplicate equipment. | Inline `invoke`. | Adds a `MachineState`, posts cash/equipment and optional term loan; stamps delivery ordinals. | Delivery notices in `machinery-system` Night pass (`applyDeliveryNotices`, line 687/2233); availability gates binding. | `machinery.machines`, `programsState.applications` order key, `finance.termLoans`; invariants validate machines and cash = ledger. | `get_machinery_status`, delivery notice. | Balanced purchase/financing postings. | `src/farmbench/engine/equipment-acquisition.ts#buyMachine` (48), `#machineTierAllowedFor` (33); `tools/registry/machinery.ts#buy_machine`. | source-verified |
| `lease_machine` | Generated fallback. | Order 68, phase `M/A/E`. Gates: catalog lease price, tier qualification, options, lead time. | Inline `invoke`. | Adds leased machine, posts first month, schedules 11 `lease_payment` items; stores expiry. | `machineryLeaseNight` settles `lease_payment`; `repossessExpiredLeases` at Night. | Machine lease stamps, `scheduled`, term loans none; leased units barred from auction. | Status shows lease expiry. | Balanced lease postings. | `equipment-acquisition.ts#leaseMachineCostCents` (102); `tools/registry/machinery.ts#lease_machine`. | source-verified |
| `refuel` | Generated fallback (`machineId`, `litres`, `source`, `grade`). | `machinery-logistics` `refuelToolEntry` order 73, phase `M/A/E`. | Inline `invoke`. | Fills machine tank from yard lots FIFO or elevator pump; schedules next-morning fuel delivery for shortfall. | Fuel delivery Night pass; yard-tank leak Night pass. | Machine `fuelTankL`/`winterDiesel`, inventory lots, `scheduled` `fuel_delivery`, prepaid expense. | Reserve/usable litres returned; cold-start notices. | Fuel expense / inventory / cash postings. | `engine/machinery.ts#refuelTank`, `#machineFuelBurnL` (1552); `tools/registry/machinery-logistics.ts#refuelToolEntry`. | source-verified |
| `schedule_maintenance` | Generated fallback (`machineId`). | `machineryToolEntries` order 47, phase `E` only. Refuses unknown machine, already scheduled, service not due. | Inline `invoke`. | Sets `maintenanceScheduled: true`; quote is `machineMaintenanceCostCents(machine)`. | `machinery-system.ts#runScheduledMaintenance` (line 2680, called at Night line 673) charges the exact quote, repairs to full condition, resets hour/km clocks, defers on insufficient cash with a notice. | Machine service clocks; cash/repairs ledger. | `SERVICE_DUE`, `MAINTENANCE_COMPLETED`, `MAINTENANCE_DEFERRED` notices. | Balanced repairs/cash posting. | `machinery-system.ts#runScheduledMaintenance`; `tools/registry/machinery.ts#schedule_maintenance`. | source-verified |
| `repair_machine` | **Hand-written** TypeBox (`machineId`, `conditionGain`, `vendor`, `workerId`, `express`). | `repairToolEntries` order 46, phase `M/A/E`. Gates: machine exists, not full, no pending repair, yard skill/parts, cash, once-key. | Inline `invoke`. | `machineRepairQuote`, `repairMachine`, sets `outOfService` + `readyTick`, persists `repairResumeWorkOrderIds`, consumes parts. | `machinery-system.ts#completeReadyRepairs` (1049, called at line 269) resumes exactly the recorded orders. | Machine condition/resale, inventory parts, ledger; `assertStateInvariants` before return. | Quote + `publishedQuoteCents` audit basis + downtime. | repairs debit = parts + labour; cash credit labour, inventory credit parts. | `engine/machinery.ts#machineRepairQuote`, `#repairMachine`, `#pausedWorkOrderIdsForMachine`; `tools/registry/machinery-repair.ts#repair_machine`. | source-verified |
| `manage_shop` (`due`/`order`/`open`/`complete`/`upgrade`/`status`) | Generated fallback; `hours` is **absent** from the provider key set (it lives only in `ENV_READINESS_HANDLER_ARG_KEYS`, not `COMMON_TOOL_ARG_KEYS`). | `shopToolEntries` order 112.1, phase `M/A/E`. | `invoke` switch (shop.ts registry lines 40–133). | `orderParts` buys parts with lead time; `openRepairJob` consumes a part, books 4 bay hours, sets machine `outOfService`/`readyTick`, pays the quote; `completeRepairJob` applies `repairMachine` after the ready day and clears service; `upgradeShopBayHours` raises `bayHours` at **zero cost** (`costCents: 0`). | No Night caller for shop jobs; completion is agent-driven. `openRepairJob` does not set `repairResumeWorkOrderIds`. | `extendedSystems.shop` (parts/jobs/bayHours) bounded by 12 lines/jobs and 64 bay hours. | `shopAlerts` publishes due/ready/replacement rows. | repairs/cash on order/open; completion posts nothing. | `engine/shop.ts#orderParts` (179), `#openRepairJob` (308), `#completeRepairJob` (426), `#upgradeShopBayHours` (138); `tools/registry/shop.ts#manage_shop`. | source-verified |

## Complete trace

1. **Registry/schema.** `machineryToolEntries` is spread into `TOOL_REGISTRY`; `repairToolEntries`, `hireContractorToolEntry` and `refuelToolEntry` are spread inside it. `repair_machine` is the only stage-2 tool with a hand-written closed `inputSchema`; the rest are generated from `fallbackArgKeysFor` (registry.ts 1401–1420). `manage_shop` advertises `upgrade` in prose but its provider key set has no `hours`, so a schema-driven caller cannot express the upgrade amount even though the handler reads `input['hours']` (shop.ts registry line 103).
2. **Availability.** No stage-2 tool declares a `prerequisite`, so all are visible from the opening in their declared phases. The enabling path for T2/T3 machines is real: `manage_workforce certify` books a seeded exam (`workforce.ts#attemptCertification`) or a hired hand carries `equipment_training`.
3. **Execution.** Purchases/leases mutate machines and the ledger and schedule future payments; refuel moves real diesel lots and schedules delivery; maintenance is executed by the Night machinery pass; repair posts cash and downtime and records resume-on-repair ids.
4. **Effective gates.** Lead times are checked against the horizon, financing is a real term loan, duplicate equipment is refused, and a machine that cannot arrive before the final planting day is refused. Fuel grade is lot-derived for yard draws and caller-chosen only for the elevator pump purchase. Maintenance charges the same quote it prints.
5. **Observation.** `get_machinery_status` reports condition, hours, out-of-service, maintenance status, lease expiry, fuel/cold state and contractor quotes; `manage_shop due/status` and `shopAlerts` report due/ready/replacement rows.
6. **Ledger/NAV.** Every mutation posts a balanced entry and recomputes `finance.cashCents` from the journal. Machine NAV is the recorded resale basis; repairs price from the stable full-condition basis so a repair cannot compound NAV.

## Resolved since prior audit

- **Prior CH-13 (Low, resolved).** `COLD_WEAR_MULTIPLIER` (`engine/machinery.ts#COLD_WEAR_MULTIPLIER`, line 167) now has live consumers: `machinery-system.ts#createMachinerySystem` (line 439), `tools/registry/inputs.ts` (line 997) and `tools/livestock/registry-livestock.ts` (line 1840). It is no longer a dead export.

## Helper liveness notes

- `bookCustomHireReplacement` (paid downtime cover) is exported but has no registered tool caller; `manage_shop` only quotes replacement cover in alerts. `quoteRepairReplacementCover` reads `state.contractorCapacityPct`, which has no engine writer in the opening, so the pool signal defaults to 100% (24 combine crew-days).
- `COLD_WEAR_MULTIPLIER` is now consumed (see above).

## Findings

- **CH-12** (Medium) — free `manage_shop upgrade`; `hours` missing from the provider schema; `openRepairJob` does not record paused work orders for resume-on-repair.
- **CH-05** (High, cross-cutting) — immediate `hire_contractor` capacity is not persisted; see Stages 3/4.
