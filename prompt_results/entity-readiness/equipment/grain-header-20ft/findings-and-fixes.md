# Findings and fixes

Re-derived from the current tree on 2026-12-29. Evidence class:
`source-verified` unless a committed test is named. No runtime probe was run.

Severity scale used: **Critical** (core-loop blocker, state corruption, harness
crash or money mint), **High** (advertised capability dead, materially
misleading, economically exploitable or major compliance gap), **Medium**
(partial mechanic, hidden state or material agent friction), **Low**
(localized schema/document/helper drift).

## Ranked findings

### GH-03 — High — A harvest order can bind a header the farm does not own or has not received

- **Where:** `src/farmbench/tools/registry-work-order-activation.ts`
  (`bindHeader`/activation `headerArg` path at ~line 1403–1590),
  `src/farmbench/engine/scheduler/machine-capability.ts` (~line 918–960),
  `src/farmbench/tools/registry-work-orders.ts` (~line 662–700) and
  `src/farmbench/tools/registry-work-order-harvest.ts` (~line 320–330).
- **What happens:** At activation the supplied `headerId` is resolved against
  the *catalog* (`machines?.find(entry => entry.id === headerArg)`), not against
  `state.machinery.machines`. A caller can name `grain_header_20ft` on a
  harvest order without owning a delivered header record. The capacity math in
  `registry-work-orders.ts` also selects the catalog `headerRow`, so width
  (6.1 m) and speed (8 kph) are granted from the catalog even though no
  header was purchased or delivered. The after-the-fact fleet-record checks in
  `machine-capability.ts` only fire when an owned record is found
  (`harvestHeaderMachine !== undefined`) and are skipped otherwise.
- **Exposure:** bypasses the 2.8M purchase / 1.47M used price, the 7-day lead
  time, lease payments and grounding after purchase. Economically exploitable.
- **Fix:** resolve `headerArg` through the owned/delivered fleet record, exactly
  as the attachment path already does (`state.machinery.machines.find(candidate
  => candidate.machineId === headerArg || candidate.equipmentId === headerArg)`
  + `machineDelivered` + `machineGrounded` + `machineLaidUpForYear`), then
  read the catalog row for width/speed from `fleetMachine.equipmentId`. Mirror
  the same ownership check in `registry-work-orders.ts` before using
  `headerRow` for capacity, and in `machine-capability.ts` fail closed when
  `harvestHeaderId` is set and no fleet record exists (code
  `MACHINE_NOT_DELIVERED` / `UNKNOWN_MACHINE`, enabling tool `buy_machine`).
- **Positive regression:** with the opening owned header, a harvest order binds
  and the work order capacity uses 6.1 m / 8 kph.
- **Negative regression:** remove the owned header from state (or set its
  `availableDay` in the future) and attempt `harvest_crop` with
  `headerId: 'grain_header_20ft'`; activation must refuse and leave cash and
  work orders unchanged.

### GH-01 — Medium — Combine setting windows are hardcoded constants, not catalog/state authorities

- **Where:** `src/farmbench/engine/machinery.ts#COMBINE_SETTING_WINDOWS`
  (line ~1778) and the duplicated thresholds in
  `src/farmbench/engine/harvest.ts#combineLossFromSettings` (line ~361).
- **What happens:** `minConcaveMm: 4`, `maxConcaveMm: 20`, `minFanRpm: 600`,
  `maxFanRpm: 1200`, `maxGroundSpeedKph: 8` are inline constants with no catalog
  provenance, no per-combine/model variation, and no run-config override. The
  values are consumed correctly by `combineRotorLossPct` and
  `combineLossFromSettings`, but they cannot be calibrated or audited as data.
- **Fix:** move the windows into the equipment catalog (e.g. per `combine` row
  `combine_setting_windows`) or a single published constant-inventory row, and
  have both `combineRotorLossPct` and `combineLossFromSettings` read that one
  authority.
- **Positive regression:** a modeled combine exposes its catalog window and an
  in-window setting produces zero rotor loss.
- **Negative regression:** a setting one point outside the catalog window is
  rejected/penalized identically from configure, harvest completion and Night
  settlement.

### GH-02 — Medium — Lodging is derived from same-day weather, not a persisted stand condition

- **Where:** `src/farmbench/engine/crop-completion-harvest.ts` (~line 1098–1117)
  and `src/farmbench/engine/crop-zone-commit.ts` (~line 484–500), both calling
  `lodgingPercentFromWeather`; observation alert in
  `src/farmbench/engine/observe-alerts.ts` (~line 1932–1958).
- **What happens:** A wind/rain day produces a bounded header loss only if a
  harvest happens on that same day; the lodging percentage is recomputed from
  `dailyWeather(seed, completedClock.day)` rather than read from persisted
  stand state. A storm three days before cutting is not remembered at cut, and
  the pre-commit alert disappears the next day. This is self-consistent for
  same-day outstanding conditions but is not a persisted stand-physics input.
- **Fix:** stamp a `lodgingPct`/`standLodging` field on `CropStandState` in the
  agronomy/weather pass, decay or recover it over dry days, and read that
  persisted field from `combineLossFromSettings`, `crop-zone-commit` and
  `buildObservation`.
- **Positive regression:** a wind event stamps stand lodging, and a harvest on
  the following dry day still reports the same lodging loss.
- **Negative regression:** an unstormed stand keeps lodging 0 across the day
  boundary.

### GHA-01 — Low — Header mass is not part of the fuel weight uplift

- **Where:** `src/farmbench/engine/machinery.ts#machineWeightFuelUpliftPct`
  (line ~1395) consumes `machine.configure.implementWeightKg`/`ballastKg`;
  `src/farmbench/catalog/data/equipment.json` has no weight field for
  `grain_header_20ft`.
- **What happens:** `machineFuelBurnL` uses the combine's published
  `fuel_l_per_hour` and calibration/terrain/quality uplifts, but mounting a 6.1 m
  header cannot raise the weight-fuel uplift because the header publishes no
  mass. The prompt's "combine-plus-header load" is only the combine plus factory
  options.
- **Fix:** add a catalog `weight_kg` for headers (and implement mounts) and have
  `configure_machine`/work-order binding add the mounted header mass to the
  weight uplift, or document it as an intentional simplification.
- **Positive regression:** mounting a header raises the computed fuel uplift
  above the bare combine.
- **Negative regression:** an un-mounted header raises nothing.

### GHA-02 — Low — Duplicate, diverging loss thresholds between the two combine-loss paths

- **Where:** `src/farmbench/engine/machinery.ts#combineRotorLossPct` uses
  `COMBINE_SETTING_WINDOWS` (concave 4–20, fan 600–1200, speed ceiling 8);
  `src/farmbench/engine/harvest.ts#combineLossFromSettings` uses concave 3/20,
  fan 600/1200/1300, speed 7/10.
- **What happens:** At 7.5 kph the settlement helper charges rotor loss even
  though the published window allows 8 kph; at a 3.5 mm concave the helper
  charges only cracked-grain dockage while `combineRotorLossPct` charges a full
  percentage point. The two paths are both reachable (crop completion vs Night
  `applyCombineLoss`) and their `combineLossApplied` idempotency key prevents
  double counting, but the thresholds themselves disagree.
- **Fix:** have `combineLossFromSettings` read `COMBINE_SETTING_WINDOWS` (or
  the single catalog authority from GH-01) instead of local literals.
- **Positive regression:** for any setting inside the published window both
  paths yield zero rotor loss.
- **Negative regression:** one point outside the window is penalized the same
  amount by both paths.

### GHA-03 — Low — `applyStructureWeatherDamage` does not reach stored implements; the live path is a separate helper

- **Where:** prompt cites
  `src/farmbench/engine/infrastructure-assets.ts#applyStructureWeatherDamage`;
  that helper handles `state.structures` and `extendedSystems.infrastructure`
  assets only. The header storm path is
  `src/farmbench/engine/infrastructure-assets.ts#applyMachineStormDamage`,
  called live from `src/farmbench/engine/events.ts` (~line 1190–1198).
- **What happens:** Functionally correct (stored headers do lose condition and
  NAV, with a `MACHINE_STORM_DAMAGE` notice), but the prompt's named helper is
  not the machine path, and `lay_up_machine`/`machineStormSheltered` is the
  protection seam rather than `protectAssetsFromFlood`.
- **Fix:** documentation/rename only; no engine change needed. Keep
  `applyMachineStormDamage` as the sole machine-storm authority and reference it
  in the prompt and lat docs.
- **Positive regression:** a storm on an uncovered header loses condition and
  shows a repair-enabling notice; a laid-up one does not.
- **Negative regression:** a torn-down shed re-exposes its laid-up header.

### GHA-04 — Low — Scheduled routine service is a Night action, not a work order

- **Where:** `src/farmbench/tools/registry/machinery.ts#schedule_maintenance`
  (line ~1733), Night settlement in
  `src/farmbench/engine/machinery-system.ts` (~line 2870).
- **What happens:** `schedule_maintenance` requires the 100 h / 500 km clock to
  be due, stamps `maintenanceScheduled`, and the next Night posts the exact
  `machineMaintenanceCostCents` debit and restores condition. It is reachable
  and priced, but it is not a scheduler work order and consumes no calendar
  delay beyond the next Night tick. That matches the code but differs from the
  prompt's "a scheduled service is a reachable work order with cost and time".
- **Fix:** either accept and document the Night-tick model, or route overdue
  service through a `service_machine` work order with the same quote.
- **Positive regression:** a due header is serviced at Night for the quoted
  cost and the service clock resets.
- **Negative regression:** a not-due header is refused with `SERVICE_NOT_DUE`
  and no cash moves.

## Confirmed resolved (not re-reported as open)

- COMMON-06 (`recommendationId` in the buy schema) — admitted by
  `fallbackArgKeysFor` and normalized to snake_case.
- COMMON-08 (lay-up silent no-op) — `lay_up_machine` returns explicit
  `NO_COVERED_STORAGE`/`SHED_FAILED` and posts one 8,500¢ line.
- Invariants at effect/tick boundaries — `assertStateInvariants` runs on
  post-invoke state in `runner/dispatcher.ts` (~line 1660) and in `runTick`.
- F-EQ-02 (odometer live only in realism rules) — `applyMachineOdometer` runs
  from `createMachinerySystem` every phase (~line 723).
- Lodging pre-commit alert and 8 kph publication — `crop:lodging` alert exists
  and both headers publish `working_speed_kph: 8`.
- GH-04 (opening NAV anchor exceeded immediate sale quote) —
  `scenario.ts#buildStartingState` stamps the opening fleet through
  `withRecomputedResale`, so the persisted 800,000¢ is the same-day quote.

## Regression-test requirement

Each finding above must ship with a positive and a negative scenario in the
entity-readiness test suite. None of these source findings was runtime-probed
in this pass.

---

## Implementation status (2027-01-02)

All flagged findings are implemented and verified against the current tree.
Where a parallel entity-readiness worker had already landed the same root-cause
fix under another finding id (CH-xx), that code is referenced and fresh
grain-header regressions were added to
`tests/unit/entity-readiness/equipment-grain-header-20ft.test.ts`.

| Finding | Severity | Status | Files / symbols changed | Evidence |
|---|---|---|---|---|
| GH-03 | High | Implemented and verified | `src/farmbench/tools/registry-work-order-activation.ts` (owned-header resolution, delivered/grounded/lay-up gates); `src/farmbench/tools/registry-work-orders.ts` (`ownedHeaderEquipmentId` gate before using the catalog width/speed row); `src/farmbench/engine/scheduler/machine-capability.ts` (fail closed on an unowned `harvestHeaderId`) | `equipment-grain-header-20ft.test.ts` block **GH-03** (owned binds; unowned refused `UNKNOWN_MACHINE` with state/cash unchanged and lower capacity; undelivered refused `MACHINE_NOT_DELIVERED`); see also **CH-01** in `equipment-corn-header-8row.test.ts` |
| GH-01 | Medium | Implemented and verified | `src/farmbench/engine/harvest.ts#COMBINE_SETTING_SAFE_WINDOW` is the single published window authority; `combineLossFromSettings` now reads it for every bound; `get_machinery_status` publishes it as `combineSettingsWindow` | `equipment-grain-header-20ft.test.ts` block **GH-01 / GHA-02** (in-window zero rotor loss; out-of-window penalised); **CH-04** |
| GH-02 | Medium | Implemented and verified | `src/farmbench/engine/agronomy.ts` stamps `CropStandState.lodgingPct` (decays 5 pts/day on dry days); `crop-completion-harvest.ts`, `crop-zone-commit.ts` and `observe-alerts.ts` read the persisted stand field with a same-day weather fallback | `equipment-grain-header-20ft.test.ts` block **GH-02** (a persisted lodged stand still loses bushels on a calm following day; an unstormed stand has no penalty); **CH-05** |
| GHA-01 | Low | Implemented and verified | `src/farmbench/engine/machinery.ts#machineWeightFuelUpliftPct` (`headerMounted` draw); `machinery-system.ts` passes the mounted-header flag; `repairQuoteBreakdown` and `quotedBurnWithWeightL` now read `machine.headerId` / `configure.headerId`; `machinery-configure.ts` passes the stamped machine | `equipment-grain-header-20ft.test.ts` block **GHA-01** (mounted header raises uplift/burn; unmounted adds nothing); **CH-06** |
| GHA-02 | Low | Implemented and verified | `src/farmbench/engine/harvest.ts#combineLossFromSettings` now derives all concave/fan/speed/rotor/sieve thresholds from `COMBINE_SETTING_SAFE_WINDOW` (no literal duplicates); the old second `combineRotorLossPct` path is no longer present in the tree | `equipment-grain-header-20ft.test.ts` block **GH-01 / GHA-02** |
| GHA-03 | Low | Implemented (documentation) and verified | `lat.md/machinery-labor.md` now names `applyMachineStormDamage` as the sole live machinery-storm authority (structures use `applyStructureWeatherDamage`) and the named-shed shelter seam. Code unchanged because the live path was already correct (`engine/events.ts`). | `equipment-grain-header-20ft.test.ts` block **F-08a** (uncovered loses condition/resale + notice; shed-covered spared; bare `laidUp` stamp stays exposed) |
| GHA-04 | Low | Accepted + documented | `lat.md/machinery-labor.md` documents the evening `schedule_maintenance` flag healed by the Night pass rather than a scheduler work order | **CH-08** test |

### Stale tests refreshed in `equipment-grain-header-20ft.test.ts`

- **F-01**: opening resale is now the engine appraisal quote (600,000c) on the
  condition-60 full-condition basis derived from the 800,000c catalog anchor,
  not the raw anchor (GH-04 engine change).
- **F-05**: helper states now set a zoned mature soybean stand and an in-window
  harvest day (230) so `harvest_field` is not refused with `ZONE_NOT_MATURE`
  or `OUTSIDE_HARVEST_WINDOW`.
- **F-08a**: a laid-up header is now spared only when `layUpStructureId`
  names a standing shed.
