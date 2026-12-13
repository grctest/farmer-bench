# Findings and fixes - frost, winterisation and burst pipe

Ranked Critical / High / Medium / Low. Fixed setup: seed 42, current ruleset,
"standard diversified farm", 365 days. Every finding is source-verified; none is
runtime-probed.

## FW-01 - Winterisation alert and observation count include dryland fields

- **Severity:** Medium
- **Evidence class:** source-verified
- **Symbols:** `environmentalReadinessAlerts`
  `src/farmbench/engine/observe-alerts.ts:1084`, winterisation block
  `:1190-1210`; `src/farmbench/engine/observe-views.ts:2337-2353`;
  contrast `hasIrrigationSystem` filter in
  `src/farmbench/tools/registry/infrastructure.ts:578-590`.
- **Why it matters:** `winterisationStatus` marks every field overdue after
  day 280 unless that field carries a current-year winterisation stamp. The
  alert and the observation `dueCount` do not check `hasIrrigationSystem`, so
  dryland fields (the default opening state has no water rights) emit a
  high-severity "burst pipes will be billed; call winterise_irrigation" alert
  every day from day 281, and the enabling tool then refuses with
  `NO_IRRIGATION_SYSTEM`. That is false hazard disclosure and real agent
  friction; it also inflates the `dueCount` readout.
- **Exact fix:** filter the field loop by `hasIrrigationSystem({ water:
  state.water, fieldId: field.id, ...(field.pivotUniformityPct === undefined ?
  {} : { pivotUniformityPct: field.pivotUniformityPct }) })` before calling
  `winterisationStatus` in `observe-alerts.ts:1190` and in the `dueCount`
  reducer at `observe-views.ts:2337`.
- **Positive regression:** field with a water right, day 281, no stamp -> the
  alert and `dueCount` appear.
- **Negative regression:** dryland field, day 281 -> no alert, `dueCount` 0.

## FW-02 - Frost-guard survival factor reduces quality on non-frost nights

- **Severity:** Low
- **Evidence class:** source-verified
- **Symbols:** `guardedLastNight` `src/farmbench/engine/agronomy.ts:1818-1821`
  and `:2063-2068`; `evaluateCropKillGates`
  `src/farmbench/engine/crop-kill-gates.ts:198-201`; thermal quality
  `agronomy.ts:1981-1988`; `advanceWaterOpsNight`
  `src/farmbench/engine/water-operations.ts:468-473`.
- **Why it matters:** the guard survival factor (0.85 when the resolved night's
  `tMinC <= 0`, else 0.70) is multiplied into thermal quality whenever a guard
  was stamped the previous night - even if the night was warm and no frost gate
  applied. So an 18,000 c arm on a warm night actively lowers that day's crop
  quality. The magnitude is bounded (one day of a season mean), but the sign is
  wrong.
- **Exact fix:** in `agronomy.ts` apply `frostSurvivalFactor` only when a frost
  gate is active for the field (e.g. `frostKillMinC <= hardinessThresholdC`, or
  have `evaluateCropKillGates` return survival 1 when
  `frostKillGate(...) >= 1`); alternatively return 1 from
  `frostProtectionOutcome` when `forecastMinC > thresholdC`.
- **Positive regression:** arm, then a warm night (`tMinC > 5`) -> guard
  survival factor 1, no thermal-quality cut.
- **Negative regression:** arm, then a hard-frost night -> survival 0.85/0.70
  applied and the stand is not killed.

## FW-03 - Agronomy passes inline the previous-night guard comparison

- **Severity:** Low
- **Evidence class:** source-verified
- **Symbols:** `src/farmbench/engine/agronomy.ts:1818-1821` and `:2063-2068`;
  canonical `frostGuardActiveOn` `src/farmbench/engine/water-rights.ts:2047-2056`.
- **Why it matters:** the canonical predicate's doc says both passes should call
  it. Two inline copies mean a future guard-semantics change (e.g. a two-night
  window) silently diverges between water operations and frost kill.
- **Exact fix:** replace both inline comparisons with
  `frostGuardActiveOn(field.frostGuardOrdinal, completedClock.yearIndex,
  completedClock.day)`.
- **Positive regression:** guard stamped yesterday -> true in both passes.
- **Negative regression:** guard stamped two days ago -> false in both.

## FW-04 - Frost-arm ids are not unique per arm

- **Severity:** Low
- **Evidence class:** source-verified
- **Symbols:** `FrostArmRecord.id` `src/farmbench/engine/water-operations.ts:405`;
  resolution by id `:488-492`; duplicate guard only compares field+target
  ordinal `:376-388`.
- **Why it matters:** arming the same field twice on one day for two different
  target days creates two records with the same id. The Night resolution marks
  every arm sharing that id resolved when either target comes due, so the second
  arm is consumed early and its outcome notice is deduplicated.
- **Exact fix:** include the target day (and a sequence) in the id, e.g.
  `FROST-${year}-${day}-${requestedDay}-${fieldId}-${ops.frostArms.length}`.
- **Positive regression:** two arms same day/field, targets 105 and 110 ->
  distinct ids; the day-105 arm resolves alone.
- **Negative regression:** re-arming the same field for the same target ->
  `ALREADY_CONTAINED`.

## FW-05 - `frostHarvestGateForField` has no live caller

- **Severity:** Low
- **Evidence class:** source-verified
- **Symbol:** `src/farmbench/engine/water-operations.ts:779-812`.
- **Why it matters:** a field-level delegate with a parity assertion exists but
  is only mentioned in doc comments (`src/farmbench/engine/weather.ts:1439`,
  `:1497`). Live harvest gates call `frostHarvestGate` directly
  (`registry-work-order-harvest.ts:541,880`, `registry-work-orders.ts:682`).
  Dead code can drift from the live path while appearing authoritative.
- **Exact fix:** route the harvest gate call sites through
  `frostHarvestGateForField`, or delete it and keep `frostHarvestGate` as the
  single entry.
- **Positive regression:** harvest a tender crop under forecast frost -> gate
  requires an override through the live tool.
- **Negative regression:** hardy crop -> no gate.

## FW-06 - Burst notice is misleading and no burst alert exists

- **Severity:** Low
- **Evidence class:** source-verified
- **Symbols:** `BURST_PIPE` notice
  `src/farmbench/engine/agronomy-field-weather.ts:293-300`; no burst entry in
  `waterOpsAlerts` `src/farmbench/engine/water-operations.ts:1066-1106` or
  `environmentalReadinessAlerts`.
- **Why it matters:** the notice says "emergency repair posted" although only
  the 65,000 c bill posted; the field remains `PIPE_BURST_ACTIVE` for up to 21
  days and irrigation stays blocked. The notice has no `enablingTool`, so the
  agent must discover `repair_burst_pipe` from `get_winterisation_status`, the
  water status or a failed irrigation.
- **Exact fix:** reword to "burst - irrigation disabled until repaired", add
  `enablingTool: 'repair_burst_pipe'` and `failedAssetIds`-style data, and emit
  a burst alert from `waterOpsAlerts` (or the winterisation block) while
  `burstActive(field, clock)`.
- **Positive regression:** burst -> alert names `repair_burst_pipe`; repair ->
  alert clears.
- **Negative regression:** expired window with stamp -> no alert but the
  status still shows the stamp.

## FW-07 - Unknown field on the frost action returns a crop error

- **Severity:** Low
- **Evidence class:** source-verified
- **Symbol:** `manage_water_ops action=frost`
  `src/farmbench/tools/registry/water-operations.ts:117-163`.
- **Why it matters:** an unknown `fieldId` yields `CROP_NOT_FROST_TENDER`
  because `field` is undefined and the eligibility check sees no crop. The
  agent is told the crop is wrong when the field does not exist.
- **Exact fix:** return `UNKNOWN_FIELD` (with `fieldId`) before the eligibility
  call when the field lookup fails.
- **Positive regression:** unknown id -> `UNKNOWN_FIELD`.
- **Negative regression:** known bare field -> `CROP_NOT_FROST_TENDER`.

## FW-08 - Expired right reported as `NO_WATER_RIGHT` at order time

- **Severity:** Low
- **Evidence class:** source-verified
- **Symbols:** `ensureFieldWater` `src/farmbench/engine/water-rights.ts:202-207`;
  `checkIrrigationFeasibility:674-687`; contrast settlement
  `applyIrrigateCompletion:1716-1722` and the observation refinement.
- **Why it matters:** an expired right makes `ensureFieldWater` return
  undefined, so the order-time rejection is `NO_WATER_RIGHT` with reason "no
  water right on this field". The settlement path and observation both know the
  right expired. The enabling tool is the same (`buy_water_right`) but the
  reason is wrong.
- **Exact fix:** in `checkIrrigationFeasibility`, when a held right exists with
  `expiresYearIndex < yearIndex`, return `WATER_RIGHT_EXPIRED` (add it to the
  union) with the permit id and expiry.
- **Positive regression:** expired right -> `WATER_RIGHT_EXPIRED`.
- **Negative regression:** no right at all -> `NO_WATER_RIGHT`.

## FW-09 - Winterisation fee posts at booking, not completion

- **Severity:** Low
- **Evidence class:** source-verified
- **Symbols:** `createWinteriseIrrigationWorkOrder`
  `src/farmbench/tools/registry-work-orders.ts:2355-2375` (fee) and `:2412`
  (stamp on completion); cancel path
  `src/farmbench/tools/registry/scheduler.ts:486-528`.
- **Why it matters:** when the order is activated (machine+operator supplied),
  the 6,000 c fee posts immediately; if the order is cancelled the fee is not
  refunded and the field is not winterised, so the agent paid and still carries
  the burst liability.
- **Exact fix:** post the fee in `applyWinteriseCompletion` (or refund on
  cancel), keeping one posting per crop year.
- **Positive regression:** queue, complete -> fee posted once, stamp set.
- **Negative regression:** queue, cancel -> no fee (or a refund), no stamp.

## WF-01 (carry-over) - `buy_water_right` accepts but ignores `acres`

- **Severity:** Low
- **Evidence class:** source-verified
- **Symbols:** `src/farmbench/tools/registry/water.ts:340-365`;
  `src/farmbench/engine/water-rights.ts:245-253`.
- **Why it matters:** `acres` is validated (`<= field.acres`) then discarded
  (listed in `ignoredArgs`); price (`registry/water.ts:371-375`) and right size
  (`water-rights.ts:248`) both use `field.acres`. Re-verified: **not a money
  exploit** - a caller cannot underpay or get a smaller-than-field right - but
  it is misleading surface.
- **Exact fix:** honour `acres` for a proportional right and price, or remove it
  from the schema and reject it explicitly.
- **Positive regression:** `acres = field.acres` -> unchanged behaviour.
- **Negative regression:** `acres < field.acres` -> explicit rejection or a
  genuinely smaller, cheaper right.

## Summary
- Critical: 0
- High: 0
- Medium: 1 (FW-01)
- Low: 9 (FW-02, FW-03, FW-04, FW-05, FW-06, FW-07, FW-08, FW-09, WF-01)
