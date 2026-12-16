# Consequence audit 09 - maintenance debt and capacity cascade

## Scope
How deferred upkeep becomes breakdown, missed windows, lost enterprise capacity and revenue loss: overdue service or skipped repair -> degraded machine -> queue stall -> shared crew/machine capacity loss -> replacement decision -> debt into the next season.

## Run identity
Seed `1`, `realism_v1`, canonical opening, observability `full`, livestock detail `individual`, perturbation `baseline`, difficulty `standard`, stance `pragmatist`, 365 days (730 for deferred-upkeep debt). Runtime **not re-probed**; no tests/lint/typecheck/`lat check`/provider run.

## Evidence classes
**source-verified** from `src/farmbench/**` read this session; **committed-artifact** from `lat.md/`/`CHANGELOG.md`; **historical** prior audits only. No **runtime-probed** claims.

## Overall verdict: Partially functional
Maintenance debt is a real settled mechanic: wear is bounded and recomputes resale from a stable full-condition basis (`src/farmbench/engine/machinery.ts#applyMachineWear`, `#withRecomputedResale`), breakdown probability is bounded (0.25 standalone, 0.6 after neglect/cold uplift), service clocks are persisted 100-hour/500-km intervals (`#MACHINE_SERVICE_INTERVAL_HOURS`, `#machineServiceOverdue`), repairs have bounded condition gain and real quotes (`#repairMachine`, `#repairQuoteCents`), shop jobs consume parts, bay and downtime (`src/farmbench/engine/shop.ts#openRepairJob`, `#completeRepairJob`), capacity is derived from the serviceable fleet (`src/farmbench/engine/scheduler/capacity.ts#capacityResourcesForState`), pinned orders cancel on one parity path (`src/farmbench/engine/scheduler/carry-over.ts#cancelParityKindForOrder`), and deferred upkeep accrues under a yearly cap (`src/farmbench/engine/finance-upkeep.ts#applyUpkeepDeferredAccrual`). Two issues remain: the service-hours read fails open when the service baseline is absent, and the annual upkeep cap can shrink below what has already accrued.

## Technical-support result
Sound in the sampled paths; no crash, double-charge or unbounded integer found.

## Economic result
Partially sound: an absent service baseline under-reports overdue service, and upkeep debt can under-accrue.

## Coverage caveats
Sampled machinery/shop/scheduler/upkeep seams; no runtime replay.
