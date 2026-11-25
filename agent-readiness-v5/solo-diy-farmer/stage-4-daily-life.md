# Stage 4 — Daily life

## Intent and design citations

`lat.md/community-welfare.md#Owner wellbeing` and `#Owner work capacity` define fatigue, injury, exposure, deterministic recovery, blocked capabilities, and owner status. `lat.md/livestock.md#Owner load and wellbeing` defines the sustainable load and hero-schedule risk.

## End-to-end trace

| Dimension | Status | Current evidence |
|---|---|---|
| Public schema / registration | Works | `get_owner_status`, `get_wellbeing_status`, `get_action_capacity`, `rest_until_fit`, `advance_one_day`, `buy_ppe`, and animal-care tools are registered. No owner-wellbeing tool requires an employed worker. |
| Availability | Partial | `rest_until_fit` is available only while the owner is fully unavailable (`src/farmbench/tools/registry/labor.ts:445`). It disappears during convalescence even though capability blocks can persist. |
| Dispatcher route | Partial | Four direct tools are capability-gated with owner-only alternatives (`src/farmbench/runner/dispatcher.ts:1037`). Generic work-order paths bypass the same blocks; see F03/F04. |
| State mutation | Works with defects | Wellbeing, exposure, injury, recovery, care ledgers, and herd reserves mutate. Routine livestock work is misclassified as confined-space exposure, and queued hazardous work records none. See F07/F15. |
| Scheduler / capacity | Partial | `ownerCapacityMultiplier` reaches `phaseCapacity` and productive work hours (`src/farmbench/engine/scheduler/capacity.ts:137`; `src/farmbench/engine/scheduler/index.ts:566`). The compact observation can still show binary `laborFactor:1`. |
| Night settlement | Works | Owner-only farms run `advanceOwnerWellbeingTick` and all `runNightDomainPasses` (`src/farmbench/engine/labor-system.ts:593`). Exposure is consumed after the injury roll (`labor-system.ts:444`). |
| Observation | Partial | `ownerStatusPayload` publishes condition, multiplier, severity, cause, blocked capabilities, and recovery nights (`src/farmbench/engine/wellbeing-system.ts:433`). Recovery guidance is not phase-aware and the expected day can cross a year boundary incorrectly. |
| Invariants | Works structurally | `assertOwnerWorkState` validates injury counters, severity, capabilities, and exposure bounds (`src/farmbench/engine/state/invariants-extra.ts:557`). It does not validate that blocked capabilities are enforced on every route. |
| Economics | Partial | Injury imposes downtime and optional sick pay; workload should reduce capacity and raise risk. Incorrect exposure and uncounted chores distort the operational cost of solo farming. |
| 365-day feasibility | Partial | Injury is recoverable through normal Night advancement and `rest_until_fit`; it is not an automatic dead end. However, capability bypasses, labor undercounting, and sleep wake blind spots prevent a strict functional verdict. |

## What works

- Owner wellbeing advances even when `state.labour` is absent, closing the old owner-only Night-pass gap.
- A rolled injury records severity, kind, cause, recovery nights, and blocked capabilities; recovery is deterministic through immobile and convalescent bands (`src/farmbench/engine/labor-system.ts:328`; `src/farmbench/engine/wellbeing-system.ts:366`).
- `ownerCapacityMultiplier` is no longer display-only: it reduces crew hours and productive order hours during convalescence.
- `get_owner_status` and `get_action_capacity` expose the same owner payload, and a solo owner has a no-hire rest path.
- `blockedAlternatives` filters candidates through current tool availability, closing the old dispatcher static-list defect.

## Broken or missing

### F06 — High — fatigue/rest policy is not enforced truthfully

The scheduler's fixed two hours per active/paused order-phase is not actual labor. Direct feeding, watering, collection, inspection, verification, pivot service, and ancillary work do not consistently consume owner hours. `REST_DAY_AFTER_DAYS` affects only a recommendation in `ownerStatus` (`src/farmbench/engine/wellbeing-system.ts:259`), and `heroScheduleDetected` has no production caller. A normal one-slot field schedule cannot exceed the sustainable ten-hour threshold, so the advertised hero-schedule constraint is largely inert.

### F07 — High — hazardous exposure is recorded at the wrong time

`ownerExposureForTool` runs only when the handler returns exactly `OK` (`src/farmbench/runner/dispatcher.ts:1440`). Hazardous crop work that is `QUEUED` records no exposure even when the scheduler later executes it. Conversely, an `OK` active order records exposure at booking time even if it is cancelled before any work. The scheduler does not append exposure when progress occurs. Night injury probability therefore does not reflect actual hazardous work.

### F09 — High — multi-day rest does not wake for critical solo-farm hazards

`criticalWakeAlerts` includes only critical zone stress, critical pen health, and withdrawal (`src/farmbench/engine/realism/zone-observation.ts:58`). Standard runs have no zones/cohorts, and ordinary herd treatment records produce only the withdrawal category. Critical feed exhaustion (`src/farmbench/engine/livestock-reserves.ts:790`), finance deadlines, incidents, power loss, and machinery stranding are not wake triggers. `rest_until_fit` uses this list through `advanceSleepDays`, so an injured solo owner can sleep through livestock starvation or mandatory payments.

### F15 — Medium — routine livestock work creates the wrong injury cause

`OWNER_EXPOSURE_TOOL_KINDS` maps every successful `manage_livestock` call to `confined_space` (`src/farmbench/runner/dispatcher.ts:157`). `blockedCapabilitiesFor('confined_space')` then blocks `bin_entry` (`src/farmbench/engine/labor-system.ts:201`), while `OWNER_CAPABILITY_TOOLS` says `manage_livestock` requires `livestock_handling` (`src/farmbench/engine/owner-exposure.ts:137`). Feeding or inspecting layers can therefore produce a respiratory/bin-entry injury attribution unrelated to the action.

The same helper treats caller-supplied `ppe:true` or `guarded:true` as guarded (`dispatcher.ts:183`). Whether those keys are publicly expressible for each hazardous tool is not established by the generated per-tool table, so this is recorded as a latent trust-boundary issue rather than a claimed public exploit.

### F11/F12 — Medium — capacity and recovery readouts disagree with callable actions

The owner view uses binary `laborFactor` rather than `capacityMultiplier`, and recovery alternatives/date are not phase- or year-aware. See Stage 1.

## Exact fix direction

- Feed one owner-labor ledger from actual productive hours and direct chore costs; exclude paused/no-progress orders and enforce remaining daily hours/rest policy before accepting work.
- Append exposure when hazardous work actually progresses, not when an order is merely accepted; remove or reconcile booking-time exposure so cancelled work does not injure the owner.
- Make exposure action-aware and align exposure kind, injury cause, blocked capability, and required tool capability.
- Expand critical sleep wake alerts to include critical reserve shortages, payable/default deadlines, open incidents, power loss, and stranded machinery.
- Publish effective capacity in the owner view and make recovery alternatives phase-aware.

## Stage verdict

**PARTIAL.** Owner injury is recoverable and capacity reduction is live, but fatigue/rest constraints, exposure semantics, sleep safety, and capability enforcement are not reliable enough to certify the solo daily-life loop.
