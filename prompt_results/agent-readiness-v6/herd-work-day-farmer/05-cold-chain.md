# Stage 5 — Cold chain (`advanceHerdWorkNight` → `vaccineEfficacy`; no public `manage_fridge`)

**Stage verdict: Functional (source-only).** Grid/generator state reaches efficacy through a live Night owner path; efficacy is consumed by both vaccination consumers and published by two reads. Recovery is via `get_power_status`, `refuel_generator` / generator repair, or waiting out the seeded outage. No cold-chain defect found; all claims are **source-verified** and runtime was **not re-probed**.

## Evidence matrix

| Gate | Status | Exact source symbol | Evidence class | Notes |
| --- | --- | --- | --- | --- |
| Exposed | Pass (no dedicated tool) | `src/farmbench/engine/herd-work.ts#herdWorkToolEntries` `case 'status'`; `src/farmbench/tools/registry/operations.ts#getPowerStatus`, `#report_grid_outage`; `src/farmbench/tools/registry/infrastructure.ts#refuel_generator` | source-verified | No `manage_fridge` action exists; fridge state is read from `status`/`get_herd_status`/observation; power tools are public. |
| Reachable | Pass | `src/farmbench/engine/power-system.ts#powerAvailable`, `#reportGridOutage`; `src/farmbench/engine/events.ts#GRID_OUTAGE_ANNUAL_PROBABILITY` | source-verified | `powerAvailable` is true with no seam; outage (25% annual draw, 3 days) or a vaccination diagnostic materializes the seam. |
| Executed | Pass | `src/farmbench/engine/herd-work.ts#advanceHerdWorkNight`, `#checkVaccineFridge`; `src/farmbench/engine/labor-system.ts#runNightDomainPasses` (line 547) | source-verified | Called in both owner-only and hired-labour Night branches; warms `+4` °C/night without power, caps at 20 °C; powered nights reset to `target + round(noise*2)` = 4..6 °C. |
| Effective | Pass | `src/farmbench/engine/vaccine-efficacy.ts#vaccineEfficacy`; `src/farmbench/tools/registry/animal-care.ts` vaccinate branch (lines 620–648); `src/farmbench/engine/herd-health-programme.ts#runHealthDiagnostic` (lines 321–353) | source-verified | `efficacy = max(0, 1 - excursions*0.1)`; both vaccination consumers roll `uniform(seed,...)<efficacy`; no record is written on a failed roll. |
| Observable and recoverable | Pass | `src/farmbench/engine/observe.ts#buildObservation` herd-work view; `src/farmbench/tools/registry/foundation.ts#herdStatus`; `src/farmbench/engine/herd-work.ts#herdWorkAlerts` | source-verified | `fridgeTempC`, `fridgeExcursions`, `vaccineEfficacy` published; high-severity `herdwork:fridge` alert; `POWER_UNAVAILABLE` notice names `refuel_generator`/`buy_automation` (`src/farmbench/engine/automation.ts`). |
| Settled and durable | Pass | `src/farmbench/engine/state/invariants-extra.ts#assertHerdWorkState`; `src/farmbench/engine/power-system.ts#advancePowerNight` | source-verified | Excursion counter is cumulative and never reset; invariant bounds temp/excursions; outage countdown and generator fuel persist. |
| Repeatable and economical | Pass | `src/farmbench/engine/events.ts` seeded outage day/roll; `src/farmbench/engine/power-system.ts#advancePowerNight` | source-verified | Seeded and replayable; power restoration is finite; no cost is posted by the fridge itself. |

## Complete trace

**Public tool/action and exact schema (source-verified).** `manage_herd_work status` reads `fridgeTempC`, `fridgeExcursions`, `vaccineEfficacy`; `get_herd_status` reads per-herd `fridge.tempC/excursions`; `observe.herdWork` carries the same numbers. `get_power_status` (`*`, operations) reports grid/fuel/backup state. `report_grid_outage` (operations, `*`), `refuel_generator` (machinery, M/A/E, `litres` positive safe integer), `buy_automation`, and `repair_infrastructure_asset` are the power levers. No `manage_fridge` action is registered.

**Registration and availability predicate (source-verified).** `advanceHerdWorkNight` is not a tool; it is a Night engine pass owned by `createLaborSystem` (`src/farmbench/engine/labor-system.ts#createLaborSystem`). `runNightDomainPasses` is called only when `clock.phase==='night'`, in both the owner-only branch (line 628) and hired-labour branch (line 1174).

**Handler (source-verified).** `checkVaccineFridge` reads `powerAvailable(state)` and a `uniform(seed,'weather',day,'fridge',0)` noise; powered → `4 + round(noise*2)`; unpowered → `min(20, previousTemp + 4)`; excursion when `temp>=9`; returns `withWork(... fridgeTempC, fridgeExcursions + (excursion?1:0))`. `advanceHerdWorkNight` short-circuits only when the seam is absent **and** power is available.

**Engine mutation (source-verified).** `HerdWorkState.fridgeTempC/fridgeExcursions`. Re-export chain: `src/farmbench/engine/herd-work.ts:35` re-exports `vaccineEfficacy` from `src/farmbench/engine/vaccine-efficacy.ts`; the registry handler imports it from that barrel (`src/farmbench/tools/registry/herd-work.ts:12`). Historical HW-05 (vaccineEfficacy re-export and Night owner) verified resolved.

**Scheduler/Night caller (source-verified).** `createLaborSystem` → `runNightDomainPasses` → `advanceHerdWorkNight`. Power countdown `advancePowerNight` runs earlier in the Night chain via `src/farmbench/engine/scheduler/index.ts#runNightAutomations` (called at line 2309); `createStandardSystems` orders scheduler before labor (`src/farmbench/engine/systems.ts#standardSystemNames`), so a restored grid is seen by the fridge pass the same night.

**Persisted state and invariants (source-verified).** `HerdWorkState` augmentation; `assertHerdWorkState` enforces `0≤fridgeTempC≤40`, `fridgeExcursions≥0`. Excursions have no reset caller (source-verified grep: only `herd-work.ts:610` increments).

**Observation/alert (source-verified).** `herdWorkAlerts` emits `herdwork:fridge` (high severity, `enablingTool:'manage_herd_work'`) when `fridgeTempC>=9`. `observe.herdWork` and `status` publish `vaccineEfficacy`.

**Ledger/NAV settlement (source-verified).** Fridge pass posts no ledger entry. Generator fuel during an outage is charged by `advancePowerNight` (`utilities` debit / `cash` credit); `refuel_generator` posts `fuel_expense` debit / `cash` credit. `computeNav` reads power availability only if the power-availability bucket is enabled (`src/farmbench/engine/power-system.ts#applyPowerAvailabilityBucket`).

**Exact source symbols (source-verified).** `advanceHerdWorkNight`, `checkVaccineFridge`, `VACCINE_FRIDGE_TARGET_C`, `VACCINE_FRIDGE_EXCURSION_C`, `vaccineEfficacy`, `powerAvailable`, `generatorUsable`, `advancePowerNight`, `runNightDomainPasses`, `herdWorkAlerts`.

**Related findings.** None new; this stage is the strongest part of the tree. Note only that efficacy loss is permanent (no reset path) — consistent with the design doc's "ten excursions collapse efficacy to zero".
