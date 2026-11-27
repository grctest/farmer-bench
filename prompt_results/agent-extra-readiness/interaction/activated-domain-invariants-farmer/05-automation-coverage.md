# Stage 5 — Automation coverage

Persona step: confirm standing night automations operate on a newly active domain on a live tick.

## Source-verified

`src/farmbench/engine/automation.ts#runNightAutomations:374-640` is invoked by `src/farmbench/engine/scheduler/index.ts#createSchedulerSystem:1856-1863` on Night ticks inside the scheduler slot. Its body:
- runs shared night passes (`advanceInfrastructureNight`, `advanceSuccessionNight`, `advanceDrainageNight`, `advanceWasteInspectionNight`, `chargeAutomationAnnualMaintenance`, `chargeAutomationLabourNight`) — 382–389;
- iterates `state.automation.rules`: `irrigation_timer` proposes an `irrigate_run` work order with `needs_activation` notice (395–519), other kinds execute only when a serviced `assetId` exists and power reaches it, else `no_execution_seam` (520–553).

There is **no branch on `activeDomains`** and no livestock/bees/machinery/storage/manure/aquaculture domain case in this function. `lat.md/scheduler.md#Standing night automations` describes rule kinds and assets, not domain coverage. Domain night effects do exist elsewhere in the tick set: `createLivestockSystem`, `createApiarySystem`, `advanceAquacultureNight` (`systems.ts:122-132,192-198`), `createMachinerySystem`, `createLaborSystem`, and `createFinanceSystem`.

## What works / what is broken

- **Works**: night rules are real (proposed orders, notices, asset effects) and are driven by persisted rule/asset seams; `no_execution_seam` is explicit rather than silent.
- **Broken**: activating a domain does **not** add any new `runNightAutomations` effect. An agent that expects a standing night action for livestock, bees, machinery, storage, manure or aquaculture from this function will not find one; those domains are touched by other TickSystems, which the observation does not label as "night automation".
- **Fix**: either add domain-tagged default night effects to `runNightAutomations` (e.g. a per-domain registry mapping domain → existing night helper) or expose a `nightEffects` slice in `Observation` naming which tick systems act on each active domain, so the coverage claim is testable per domain.
