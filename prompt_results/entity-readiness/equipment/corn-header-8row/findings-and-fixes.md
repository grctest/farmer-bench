# Findings and fixes

Re-derived from the current tree on 2026-12-29. Evidence class:
`source-verified` unless a committed test is named. No runtime probe was run.

Severity scale: **Critical** (core-loop blocker, state corruption, harness crash
or money mint), **High** (advertised capability dead, materially misleading,
economically exploitable or major compliance gap), **Medium** (partial mechanic,
hidden state or material agent friction), **Low** (localized
schema/document/helper drift).

## Ranked findings

### CH-01 — High — A harvest order can bind `corn_header_8row` without owning or receiving it

- **Where:** `src/farmbench/tools/registry-work-order-activation.ts`
  (`resolveMachineBinding`, `headerArg` branch ~line 1503–1600),
  `src/farmbench/engine/scheduler/machine-capability.ts` (~line 917–1030),
  `src/farmbench/tools/registry-work-orders.ts` (~line 662–700) and
  `src/farmbench/tools/registry-work-order-harvest.ts` (~line 320–420).
- **What happens:** In `resolveMachineBinding`, the `attachmentId` branch checks
  `state.machinery.machines` (owned, delivered, not grounded, not laid up) but
  the `headerId` branch only resolves `catalog.equipment.machines.find(...)`.
  So a harvest order can name `corn_header_8row` with no owned/delivered fleet
  record. `registry-work-orders.ts` then reads the catalog `headerRow` for
  6.1 m width / 8 kph speed, so the capacity benefit is granted too. The
  after-the-fact checks in `machine-capability.ts` only fire when an owned
  header record is found (`harvestHeaderMachine !== undefined`), and a missing
  record means no header wear is charged by `workingHeaderMachineId`.
  This is the pre-existing GH-09 caveat that remains open.
- **Exposure:** bypasses the 2,200,000¢ / 1,155,000¢ price or 49,500¢/month
  lease, the 7-day lead time, condition 60 wear and header breakdown. Economically
  exploitable.
- **Fix:** resolve `headerArg` through the owned fleet record exactly as the
  attachment branch does (`state.machinery.machines.find(candidate =>
  candidate.machineId === headerArg || candidate.equipmentId === headerArg)`,
  plus `machineDelivered`/`machineGrounded`/`machineLaidUpForYear`), then read
  the catalog row from `fleetMachine.equipmentId` for width/speed. Mirror the
  ownership check in `registry-work-orders.ts` before using `headerRow`, and in
  `machine-capability.ts` fail closed with `MACHINE_NOT_DELIVERED` /
  `UNKNOWN_MACHINE` when a header id is set but no fleet record exists
  (enabling tool `buy_machine`).
- **Positive regression:** with the opening owned header, `harvest_crop` binds
  and capacity uses 6.1 m / 8 kph, and the header takes wear.
- **Negative regression:** remove the owned header (or push its `availableDay`
  into the future) and activate a harvest with `headerId: 'corn_header_8row'`;
  activation must refuse, leave cash/work orders unchanged, and not grant the
  catalog capacity.

### CH-02 — Medium — Standard opening fleet blocks a second corn-header acquisition

- **Where:** `src/farmbench/tools/registry/machinery.ts`
  `duplicateEquipmentAcquisition` (~line 600), called by `buy_machine`
  (~line 1006) and `lease_machine` (~line 1880);
  `src/farmbench/engine/scenario.ts` starting fleet includes `corn_header_8row`.
- **What happens:** The standard opening scenario already includes one
  `corn_header_8row`. The persona's buy-new (2,200,000¢), buy-used
  (1,155,000¢) or lease (49,500¢/month) paths return `DUPLICATE_EQUIPMENT`
  until the opening header is sold. The 7-day lead-time queue can only be
  exercised after a sell→buy cycle.
- **Exposure:** not a money mint; it blocks the documented acquisition path in
  the standard opening state and misleads a naive agent into believing the
  header cannot be bought.
- **Fix:** either exclude the pre-stocked header from the duplicate guard for
  headers (allowing a second header for extra capacity), or allow
  `buy_machine`/`lease_machine` to quote and queue a replacement while the
  opening unit remains owned, distinguishing "duplicate catalog acquisition"
  from "sell first". Alternatively document the sell-first requirement in the
  `buy_machine` description and enabling data.
- **Positive regression:** after selling the opening header, `buy_machine`
  accepts `corn_header_8row` and queues a 7-day delivery.
- **Negative regression:** attempting to buy a second copy while one is owned
  returns `DUPLICATE_EQUIPMENT` with no cash movement, and the message names
  the enabling `sell_machine`.

### CH-03 — Medium — `configure_machine` provider schema omits the combine-setting keys its handler reads

- **Where:** `src/farmbench/tools/registry/machinery-configure.ts` (handler
  reads `cylinderConcaveMm`, `fanRpm`, `groundSpeedKph`, `rotorSpeedRpm`,
  `sieveOpeningMm`; tool has no hand-written `inputSchema`), produced through
  `src/farmbench/tools/input-schema-fallbacks.ts#fallbackArgKeysFor`;
  `src/farmbench/tools/registry.ts` `aliasExpandedSchema`.
- **What happens:** `findTool('configure_machine').inputSchema.properties`
  (inspected) has `machine_id` but not `machineId`, has `headerId` but not
  `header_id`, and has none of the five combine-setting keys. The validation
  schema (`validationInputSchema`) does admit them (and normalises camelCase),
  so a call that supplies them validates, but an agent reading the exposed JSON
  schema cannot discover that `configure_machine` persists combine settings.
- **Exposure:** discoverability / parity gap only; the per-order
  `harvest_field` schema does document the settings.
- **Fix:** give `configure_machine` an explicit input schema (or add a
  handler-surface parity row) listing the combine setting keys, `machineId`,
  `headerId`, `cropId`, `operation`, `attachmentId`, `options` and
  `mismatchOverride`, so the exported schema matches `validationInputSchema`.
- **Positive regression:** `exportToolSchemas()` includes
  `cylinderConcaveMm`, `fanRpm`, `groundSpeedKph`, `rotorSpeedRpm`,
  `sieveOpeningMm`, `machineId`, `headerId` on `configure_machine`.
- **Negative regression:** a schema-parity test fails if the declared schema
  and `handlerArgSurfaceFor('configure_machine')` diverge.

### CH-04 — Medium — Combine setting windows are hardcoded and the two loss paths disagree

- **Where:** `src/farmbench/engine/machinery.ts#COMBINE_SETTING_WINDOWS`
  (4–20 mm, 600–1200 rpm, 8 kph) used by `combineRotorLossPct`; duplicated
  local literals in `src/farmbench/engine/harvest.ts#combineLossFromSettings`
  (3/20 mm, 600/1200/1300 rpm, speed >7 and >10).
- **What happens:** The windows are constants, not catalog/run-config
  authorities, and the settlement helper and Night helper disagree. A harvest
  at 7.5 kph is inside the published 8 kph ceiling, yet `combineLossFromSettings`
  charges `(7.5 − 7) × 0.9 = 0.45%` rotor loss. At 3.5 mm concave one path
  charges dockage only while the other charges a full percentage point.
- **Exposure:** a compliant agent is penalised; results depend on which pass
  settles the lot.
- **Fix:** make one authority (catalog per-combine `combine_setting_windows`,
  or a single published constant) and have both `combineRotorLossPct` and
  `combineLossFromSettings` read it.
- **Positive regression:** a 7.5 kph, 12 mm, 900 rpm setting yields zero rotor
  loss from both paths.
- **Negative regression:** one point outside the authority yields identical
  penalties from both paths.

### CH-05 — Medium — Lodging is derived from same-day weather, not a persisted stand condition

- **Where:** `src/farmbench/engine/crop-completion-harvest.ts` (~line 1098–1117),
  `src/farmbench/engine/crop-zone-commit.ts` (~line 484–500), and the
  `crop:lodging` alert in `src/farmbench/engine/observe-alerts.ts` (~line 1932–1958),
  all calling `lodgingPercentFromWeather`.
- **What happens:** The lodging percentage is recomputed from the cut day's
  seeded weather instead of a persisted stand field. A storm three days before
  harvest is not remembered at cut, and the pre-commit alert disappears the
  next day. The header loss is still applied when a lodged stand is cut on the
  same day, but the "ruined conditions" memory is not durable.
- **Fix:** stamp a `lodgingPct` on `CropStandState` in the agronomy/weather
  pass, decay/recover over dry days, and read that persisted field from
  `combineLossFromSettings`, `crop-zone-commit` and `buildObservation`.
- **Positive regression:** a wind/rain event stamps stand lodging; a harvest on
  a following dry day still charges the persisted lodging loss.
- **Negative regression:** an unstormed stand keeps lodging 0 across the day
  boundary and cuts with no extra header loss.

### CH-06 — Low — Header load does not enter fuel burn

- **Where:** `src/farmbench/engine/machinery.ts#machineFuelBurnL`,
  `machinery-system.ts` `fuelRateLPerHour` (combine `fuel_l_per_hour = 32`);
  `equipment.json` has `fuel_l_per_hour: null` and no weight for
  `corn_header_8row`; `machineWeightFuelUpliftPct` reads
  `machine.configure.implementWeightKg` (absent for a header).
- **What happens:** The combine's published rate is the only burn basis;
  mounting a 6.1 m header cannot raise the weight/fuel uplift. The prompt's
  "combine-plus-header load" is therefore not modelled.
- **Fix:** add a catalog header mass/fuel-draw coefficient and fold the
  mounted header into `machineWeightFuelUpliftPct`/burn in
  `configure_machine`/the Night pass, or explicitly document the simplification.
- **Positive regression:** mounting the header raises computed burn above a
  bare combine.
- **Negative regression:** an unmounted header raises nothing.

### CH-07 — Low — Prompt-named `applyStructureWeatherDamage` is not the machine storm path

- **Where:** prompt cites
  `src/farmbench/engine/infrastructure-assets.ts#applyStructureWeatherDamage`;
  that helper handles `state.structures` and infrastructure assets only. The
  live header storm path is
  `src/farmbench/engine/infrastructure-assets.ts#applyMachineStormDamage`,
  called from `src/farmbench/engine/events.ts` (~line 1190–1198).
- **What happens:** Functionally correct (uncovered headers lose condition and
  NAV with a `MACHINE_STORM_DAMAGE` notice), but the prompt's named helper is
  not the machine path.
- **Fix:** documentation-only; reference `applyMachineStormDamage` and
  `lay_up_machine`/`machineStormSheltered` as the machine protection seam.
- **Positive regression:** uncovered header loses condition on storm; laid-up
  and covered header does not.
- **Negative regression:** a failed shed re-exposes its stored header.

### CH-08 — Low — Routine service is a Night action, not a scheduler work order; header hours clock starts late

- **Where:** `src/farmbench/tools/registry/machinery.ts#schedule_maintenance`
  (~line 1733); `machineServiceOverdue`; Night `runScheduledMaintenance`.
- **What happens:** `schedule_maintenance` requires the 100 h or 500 km clock
  to be due ({condition}-band alert points to `repair_machine` instead). The
  header starts with `engineHours: null`, and `applyMachineWear` only converts
  it to a numeric clock after the first worked pass; the header accrues no
  odometer (only road-haul work orders do). Consequently routine service is
  reachable only after 100 cutting hours. It is priced and applied at the next
  Night tick, not as a calendar-delayed work order.
- **Fix:** either accept and document the Night-tick model, or route overdue
  service through a `service_machine` work order with the same quote; also set
  the opening header's service baseline so the 100 h clock is meaningful from
  day 1.
- **Positive regression:** a due header services at Night for the quoted cost
  and resets the service clock.
- **Negative regression:** a not-due header returns `SERVICE_NOT_DUE` with no
  cash movement.

## Confirmed resolved (not re-reported as open)

- COMMON-06 (`recommendationId` in `buy_machine`) — admitted by
  `fallbackArgKeysFor` and normalised.
- COMMON-08 (silent lay-up no-op) — `lay_up_machine` returns explicit
  `NO_COVERED_STORAGE`/`SHED_FAILED` and posts one 8,500¢ line.
- Invariants at effect/tick boundaries — `assertStateInvariants` runs on
  post-invoke state in `runner/dispatcher.ts` (~line 1660) and in `runTick`.
- F-EQ-02 (odometer only in realism rules) — `applyMachineOdometer` runs every
  phase from `createMachinerySystem` (~line 723).
- Lodging pre-commit alert and 8 kph publication — `crop:lodging` alert exists
  and `corn_header_8row` publishes `working_speed_kph: 8`.
- GH-04 (opening NAV anchor above immediate quote) — opening fleet is stamped
  through `withRecomputedResale`, so 700,000¢ is the same-day quote.

## Regression-test requirement

Each finding must ship with a positive and a negative scenario in the
entity-readiness test suite. None were runtime-probed in this pass.
