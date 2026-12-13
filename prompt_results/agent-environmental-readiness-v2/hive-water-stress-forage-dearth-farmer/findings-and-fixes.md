# Findings and fixes - hive-water-stress forage-dearth farmer

Ranked by severity. All findings are `source-verified`; no runtime probe was run. Summary:
Critical 0, High 0, Medium 4, Low 3.

---

## HWS-01 - Water health debit is cancelled by the generic health recovery

- **Severity:** Medium
- **Evidence:** `src/farmbench/engine/bees.ts#updateColony` recovers `+1` health per tick
  when `miteLevel <= MITE_HEALTH_DEBIT_THRESHOLD` (lines 450-455). The apiary tick then
  subtracts `water.healthLoss` (0.5, `COLONY_WATER_STRESS_HEALTH_PER_TICK`) after
  `updateColony` (lines 1342-1347). Net change on a dehydrated, low-mite colony is +0.5 per
  tick; at 100 health it oscillates 100 -> 99.5.
- **Why it matters:** the published water stress penalty has almost no net effect on
  health, so dehydration is only visible through the nectar factor, and the colony keeps
  "recovering" while out of water.
- **Exact fix:** apply the water debit inside `updateColony` (or pass it as a
  `healthDebit` field) so recovery and debit net in one place, and floor recovery at zero
  while `waterStressed` (e.g. `healthDelta = miteDebit - waterDebit` with recovery only
  when neither applies).
- **Positive regression:** a dehydrated colony's health is strictly non-increasing over
  consecutive dry ticks.
- **Negative regression:** a watered colony still recovers to 100.

---

## HWS-02 - Implicit 4 L reserve is not honoured by refill or status

- **Severity:** Medium
- **Evidence:** `consumeColonyWater` uses `colony.waterL ?? COLONY_WATER_DEFAULT_L` (4)
  (`src/farmbench/engine/bees.ts`, line 130); `manageBeesWater` computes
  `(colony.colony.waterL ?? 0) + quantityL`
  (`src/farmbench/tools/livestock/registry-livestock-bees-actions.ts`, line 523); the
  status readout prints `entry.colony.waterL ?? 0`
  (`src/farmbench/tools/livestock/registry-livestock-bees.ts`, line 196).
- **Why it matters:** hauling 1 L to a never-watered colony reduces its effective reserve
  from 4 L to 1 L, and the agent sees 0 L while the engine consumes 4 L.
- **Exact fix:** export a single `colonyWaterReserve(colony)` helper that applies
  `COLONY_WATER_DEFAULT_L`, and use it in consume, refill and every readout; persist the
  default on colony creation so the field is never absent.
- **Positive regression:** refilling a virgin colony by 1 L yields 5 L.
- **Negative regression:** colonies with a recorded reserve are unchanged.

---

## HWS-03 - Refill charges for the requested volume, not the delivered volume

- **Severity:** Medium
- **Evidence:** `costCents = colonyWaterHaulCostCents(quantityL)` (line 471) is charged
  before `newWater = Math.min(maxWaterL, current + quantityL)` (line 523). `maxWaterL` is
  `COLONY_WATER_DEFAULT_L * 75 = 300` (line 443).
- **Why it matters:** a nearly full tank pays for litres it cannot hold; with distinct
  `actionId`s this repeats all day.
- **Exact fix:** compute `deliveredL = min(quantityL, maxWaterL - reserve)` before pricing,
  reject `deliveredL <= 0` with `TANK_FULL`, and charge
  `colonyWaterHaulCostCents(deliveredL)`.
- **Positive regression:** at 295 L, a 100 L request delivers 5 L and charges 10 cents.
- **Negative regression:** below the cap, delivered equals requested.

---

## HWS-04 - Water demand is flat: ignores heat, drought and colony size

- **Severity:** Medium
- **Evidence:** `COLONY_WATER_L_PER_TICK = 1` (`src/farmbench/engine/bees.ts`, line 83) and
  `consumeColonyWater` reads no weather or population.
- **Why it matters:** the lens is the *joint* action of water draw and drought dearth; a
  40 C drought day draws the same as a cool day, so the heat half of the mechanism is
  absent and the agent has no reason to haul more in a heat wave.
- **Exact fix:** pass the day's `tMaxC` (and drought severity) into `consumeColonyWater`
  and scale the draw with a bounded curve, e.g. `1 + clamp((tMaxC - 25) * 0.08, 0, 1.5)`,
  optionally scaled by `population / 10000`; publish the resolved demand in the apiary
  view.
- **Positive regression:** a 40 C day draws strictly more than a 20 C day.
- **Negative regression:** at 25 C the draw stays 1 L.

---

## HWS-05 - Dearth severity differs between the tick and the observation

- **Severity:** Low
- **Evidence:** the tick derives `droughtSeverity` as 0.8 for an active drought event, 0.6
  for a drought regime, or a dry-streak value (`src/farmbench/engine/bees.ts`, lines
  1125-1135). The apiary view computes `forageIndex` with `droughtSeverityForState`
  (`src/farmbench/engine/water-rights.ts`, lines 310-319), which returns the event's
  severity magnitude, and 0 when no event is active even under a drought regime
  (`observe-views.ts`, lines 3694-3695 and 3806).
- **Why it matters:** the displayed forage index can disagree with the dearth decision,
  so the agent can misjudge whether a dearth is in force.
- **Exact fix:** extract the tick's severity derivation into one exported helper and call
  it from both the tick and the observation.
- **Positive regression:** the observation's severity equals the value the tick used.
- **Negative regression:** neutral years are unchanged (0).

---

## HWS-06 - No hot-dry versus watered counterfactual arm

- **Severity:** Low
- **Evidence:** no runner lens fixes weather or water for the apiary; the only comparison
  is replaying the same seed with different `manage_bees action=water` calls, with no
  report pairing the arms.
- **Why it matters:** the profit stage cannot be measured out of the box.
- **Exact fix:** add a two-arm apiary lens on one seed (dehydrated vs watered, or fixed hot
  vs mild) and publish the honey kilogram, health and NAV delta.
- **Positive regression:** the watered arm reports more honey kilograms and NAV.
- **Negative regression:** default runs are bit-identical.

---

## HWS-07 - Reserve is not published as days remaining

- **Severity:** Low
- **Evidence:** the apiary view shows `waterL` only (`observe-views.ts`, line 3809); the
  draw constant is not in any readout.
- **Why it matters:** an agent must know the hidden 1 L/tick constant to reason about how long a reserve lasts.
- **Exact fix:** add `waterDaysRemaining = waterL / (COLONY_WATER_L_PER_TICK * ticksPerDay)`
  and the resolved per-day demand to the apiary view.
- **Positive regression:** 4 L at 4 L/day reads 1 day.
- **Negative regression:** existing fields are unchanged.
