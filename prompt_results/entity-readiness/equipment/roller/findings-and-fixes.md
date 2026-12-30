# Findings and fixes — the roller

Re-derived on 2026-12-29 from the current tree for `prompts/plan-prompt/equipment-21-roller.md`.
Evidence class `source-verified` unless noted. No runtime probe was performed.

Ranking: **Critical** (core-loop blocker, state corruption, harness crash, money mint), **High**
(advertised capability dead, materially misleading, economically exploitable, major compliance
gap), **Medium** (partial mechanic, hidden state, material agent friction), **Low** (localized
schema/document/helper drift).

## Open findings

### ROLLER-01 — High — zoned roll skips crust break, emergence recovery and establishment bonus

- **Where:** `src/farmbench/engine/scheduler/zone-commit.ts#ZONE_COMMITTABLE_OPS` (contains
  `roll`), `src/farmbench/engine/scheduler/zone-commit.ts#applyZoneCompletion` (case `'roll'`),
  `src/farmbench/engine/scheduler/index.ts#createSchedulerSystem` (skips
  `applyFieldOperationCompletion` for zoned committable ops),
  `src/farmbench/engine/crop-operations.ts#applyFieldOperationCompletion`.
- **What:** the whole-field roll settlement (crust accumulator break/penalty, emerged-plant
  recovery, yield-potential ±, `ROLL_PRE_PLANT` / `ROLL_WINDOW_CLOSED` disclosure) is only in
  `applyFieldOperationCompletion`. A roll order that carries `zones` (the opening fields are zoned)
  commits through `applyZoneCompletion`, which only scales `residueKgHa` and stamps
  `lastRollYearIndex/Day`. The scheduler deliberately skips the whole-field completion for zoned
  committable ops, so the agronomic effect is lost while fuel, wear and attach time are charged.
- **Fix:** extract the roll branch body of `applyFieldOperationCompletion` into a shared exported
  helper (e.g. `applyRollSettlement(state, fieldIndex, order, completedClock)`) and call it from
  both the whole-field branch and the `'roll'` case of `applyZoneCompletion` (using the same
  `effectiveFraction`-proportional application as the other zone-committable ops), or remove
  `roll` from `ZONE_COMMITTABLE_OPS` so zoned rolls settle whole-field. Also emit the
  `ROLL_WINDOW_CLOSED` / `ROLL_PRE_PLANT` notices from the shared helper so the zoned path is
  disclosed.
- **Positive regression:** create a zoned opening field with a planted corn stand, an in-window
  roll order carrying `zones: [firstZone]`; complete it through the scheduler; assert
  `cropStand.crustLossPct` decreased, `emergedPlantsPerAcre` recovered, `yieldPotentialPerAcre`
  scaled by 1.025, and `residueKgHa` reduced.
- **Negative regression:** complete the same zoned roll with a stand 6 days after planting; assert
  the `ROLL_WINDOW_CLOSED` notice is present and `yieldPotentialPerAcre` did not gain the 1.025
  multiplier.

### ROLLER-R-02 — Low — `crustingStandFactor` is a deprecated alias with no production caller

- **Where:** `src/farmbench/engine/timing-curves.ts#crustingStandFactor`
- **What:** the exported helper only appears in `tests/unit/entity-readiness/crops-corn.test.ts`
  and `tests/unit/final-bio-crops.test.ts`; the live curve is
  `crustingEmergenceLossFraction`. Carried forward as still open.
- **Fix:** either delete the alias and update the two tests to call
  `crustingEmergenceLossFraction` directly, or keep it explicitly documented as a deprecated test
  helper and exclude it from the live map.
- **Positive regression:** a fresh roll in-window on a loam field lowers `crustLossPct` through
  `crustingEmergenceLossFraction`; assert the live function is the one referenced.
- **Negative regression:** assert there is no `src/` call site of `crustingStandFactor` (a grep
  guard) once the alias is removed.

### ROLLER-03 — Low — `mudWorkHours` also counts frozen-ground and forced-work hours

- **Where:** `src/farmbench/engine/machinery.ts#applyMachineWear`
- **What:** the block that increments `mudWorkHours` (and `weatherWearDeltaPct`) runs whenever
  `weatherMultiplier > 1`, so frozen-ground (×1.6) and traffic-override (×1.5) hours are counted
  and labelled as mud-work hours; `observe-alerts.ts` then reports "mud-work hour(s)" for frozen
  work.
- **Fix:** gate `mudWorkHours` on the muddy condition (`waterFraction >= MUD_WEAR_WATER_FRACTION`)
  or add a separate `coldWorkHours`/`forcedWorkHours` counter; keep `weatherWearDeltaPct` as the
  generic delta.
- **Positive regression:** work the roller on a fit, warm field (`waterFraction 0.4`, `temp 15`)
  and assert `mudWorkHours` stays 0; then work on a saturated field and assert it increments.
- **Negative regression:** work on frozen ground with `waterFraction 0.4` and assert
  `mudWorkHours` does not increment (or a distinct `coldWorkHours` does).

## Resolved / not re-reported (current source confirms)

These were checked again in this pass and are **not** open findings:

- Duplicate second purchase is refused with `DUPLICATE_EQUIPMENT` (`duplicateEquipmentAcquisition`).
- The roller has no calibration kinds (`calibrationKindsForMachine` → `[]`), so no fake
  calibration overdue is created.
- `recommendationId` is admitted into the closed `buy_machine` schema via
  `fallbackArgKeysFor` / `DEALER_HANDLER_ARG_KEYS`.
- `lay_up_machine` is provider-visible and returns explicit non-destructive codes
  (`NO_COVERED_STORAGE`, `SHED_FAILED`, `SHED_FULL`, `ALREADY_LAID_UP`) and posts one 8500¢ ledger
  line.
- `assertStateInvariants` runs on post-invoke state in `src/farmbench/runner/dispatcher.ts`.
- `applyMachineOdometer` runs unconditionally on every phase.
- A roll changes crusting/stand state in-window (unzoned path).
- Leased kit is repossessed at expiry and `machineCapabilityVerdict` refuses an expired lease with
  `MACHINE_NOT_DELIVERED` (`reason: 'lease_expired'`).
- `refuel` refuses an implement without an on-board tank (`POWER_UNIT_REQUIRED`).

## Notes

- Prior report contents in this folder were replaced; this pass re-derives from current source.
- Runtime probes (fixed-seed dispatcher runs) were not performed.
- No source, test, catalog, config or `lat.md/` file was modified.
