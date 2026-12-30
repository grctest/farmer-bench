# Stage 7 — Wear, service and breakdown

**Status: Fully functional (source-verified)** for the implemented engine
authorities; the only caveat is that the spreader's own condition does not feed
its spread rate (F05, earlier stage).

## Wear

- `applyMachineWear` (`src/farmbench/engine/machinery.ts#applyMachineWear`):
  `wearPoints = min(5, hours × wearFactor × 0.1 × weatherWearMultiplier × (1 +
  overloadUplift))`; condition is floored at 0, `engineHours` accumulates, and
  resale is recomputed via `withRecomputedResale`.
- `wearFactor` on a working tick is `(freezing ? COLD_WEAR_MULTIPLIER (4) : 0.5)
  × (1 + fuelQualityUplift) × (1 + foulingUplift)` (`machinery-system.ts`).
  The spreader is a tractor-mounted implement (`fouledImplement` is limited to
  tillage/plant, so no fouling branch on a spreader) and takes wear when it is
  the `workingMachineId` (i.e. bound/configured as the attachment).
- Fuel-quality uplift and `terrainFuelUplift`/`weatherWearMultiplier` are live.

## Service

- `MACHINE_SERVICE_INTERVAL_HOURS = 100` and
  `MACHINE_SERVICE_DISTANCE_KM = 500`; `machineHoursUntilService(machine)` is
  `max(0, 100 − (engineHours − lastServiceEngineHours))`.
- `machineServiceOverdue` (machinery.ts) flags a service due; at Night
  `runScheduledMaintenance` (`src/farmbench/engine/machinery-system.ts`) charges
  the condition-gain repair quote, floored at the NAV uplift
  (`machineMaintenanceCostCents` = max(quote, navGain)), resets the hour/odometer
  clocks on completion, and emits `SERVICE_DUE` / `MAINTENANCE_DEFERRED` notices
  with `enablingTool: 'schedule_maintenance'` (`schedule_maintenance`, phase `E`).
- The scheduler's bind gate refuses an overdue machine with `DUE_SERVICE`
  (`enablingTool: 'schedule_maintenance'`) for the power unit and attachments.
- Odometer: `applyMachineOdometer` (`machinery-system.ts#applyMachineOdometer`)
  runs unconditionally on every phase and every ruleset (the previously-known
  ruleset-only gap is closed).

## Breakdown

- `breakdownHazard(machine, hours) = min(0.25, 0.01 + 0.15 × ((100 −
  condition)/100) × min(1, hours/10))`.
  `machineBreakdownProbability(base, { inRegime, neglectUplift, coldRisk })` adds
  neglect (in regime) and cold risk, cap **0.6**.
- `rollBreakdown` is called in the live machinery tick with the `machinery` RNG
  stream (seeded, per-tick coordinates). A breakdown sets `outOfService`,
  `readyTick`, `repairTimeDays`, `repairVendor`, `partsStatus`,
  `workshopJobId`, pauses active/reserved orders, reels `repairQuote.days`, and
  emits an alert (`MACHINE_GROUNDED` / breakdown pause). A broken spreader
  pauses the work order just like the tractor.
- A grounded machine (<40 condition) has `machineWorkRateFactor = 0`, pauses
  active orders, and its machineCapabilityVerdict refuses binding
  (`MACHINE_OUT_OF_SERVICE`, `enablingTool: repair_machine`).
- "Corrosive-lime case": no separate corrosive-lime wear multiplier exists in
  the machinery engine; lime handling is not a modelled wear source; `fouling`
  applies only to till/plant. This is a documented absence rather than a silent
  bug.

## Evidence matrix

| Gate | Evidence | Class |
|---|---|---|
| Exposed | `get_machinery_status` (condition, hours, hours-until-service, km, calibration); `schedule_maintenance`; `repair_machine` | source-verified |
| Reachable | `runScheduledMaintenance` + `applyDeliveryNotices` + breakdown in `createMachinerySystem` | source-verified |
| Executed | `applyMachineWear` persisted each working tick; breakdown rolls seeded | source-verified |
| Effective | condition/hours mutate; `machineWorkRateFactor` reads persisted condition; `outOfService` pauses orders | source-verified |
| Observable | `SERVICE_DUE`, `MAINTENANCE_DEFERRED`, `MACHINE_GROUNDED`, breakdown pause notices with enabling tool | source-verified |
| Settled | service cash posts once at Night (deferred if cash insufficient); no partial posting | source-verified |
| Repeatable | deterministic wear and seeded breakdown | source-verified |

## Trace

- Night machinery pass → per-machine working/idle folding → `applyMachineWear`
  → `breakdownHazard`/`machineBreakdownProbability` → `rollBreakdown` →
  `machineRepairQuote` → pause → notices.
- `runScheduledMaintenance` → `machineMaintenanceCostCents` → ledger post →
  reset service clocks → notice.
- `schedule_maintenance` (`src/farmbench/tools/registry/machinery.ts`, order 47)
  sets `maintenanceScheduled`.
- Persistence: `state.machinery.machines[*]` (`condition`, `engineHours`,
  `lastServiceEngineHours`, `odometerKm`, `outOfService`, `readyTick`).

## Residual

- The spreader's condition is persisted and its wear is real, but unlike
  till/weed it contributes no `productiveHours` scaling for `fertilize`
  (F05) and is not read by the uniformity math (F01).
