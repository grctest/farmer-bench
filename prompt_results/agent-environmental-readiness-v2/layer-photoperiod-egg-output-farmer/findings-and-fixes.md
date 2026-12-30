# Findings and fixes

Findings for `prompts/environmental-prompts/75-layer-photoperiod-egg-output-farmer.md`,
re-derived on 2026-12-29 from the current tree (`source-verified`) and fixed-seed
seed-1 dispatcher probes (`runtime-probed`). Probe scripts and outputs are in
`probes/`.

Severity ladder: High = blocks the lens; Medium = misleads or blocks an adjacent
step; Low = incorrect metadata / edge case; Info = balance or calibration note.

---

## 1. [High] Winter trough-heater install deadlocks the water gate

**What is wrong**

`stockWaterOutage` (`src/farmbench/engine/livestock-husbandry.ts:1929`) returns
`true` when `herd.waterQuality !== undefined && (herd.waterReserveL ?? 0) <= 0`.
`manage_water_ops action=heater` (`src/farmbench/tools/registry/water-operations.ts:185`
→ `installTroughHeater`) stamps `waterQuality: { heated: true, ... }` on the herd
while the opening state's reserve is `0`. The `water` gate then refuses both
`manage_livestock action=water` (`waterLivestock`, `registry-livestock.ts:2101`)
and `husbandry_task task=water` (`registry/animal-care.ts:410`) with `WATER_EMPTY`
and `enablingTool: "manage_water_ops"`. The agent cannot refill, so it cannot
feed the flock either (`feedLivestock` shares the gate).

Seed 1 freezes troughs through day 31 and again from day 246, so a winter-season
layer flock hits this immediately.

**Evidence (`runtime-probed`)**

`probes/probe-winter-water.seed1.out`:

- baseline (no heater): `manage_livestock action=water` → `OK`, reserve 15 L.
- after `manage_water_ops action=heater` → `OK`: `waterQuality { qualityScore: 1,
  heated: true, frozenFraction: 0 }`, `waterReserveL: 0`.
- `manage_water_ops action=trough` → `OK, clear: true`.
- `manage_livestock action=water` → `WATER_EMPTY`, `reason: "stock water outage:
  restore drinkable water before filling"`.
- `husbandry_task task=water` → `WATER_EMPTY` (same reason).

**Fix**

Make a clear, heated trough a supply-gate bypass rather than an outage. In
`src/farmbench/engine/livestock-husbandry.ts#stockWaterOutage`:

```ts
const clearedToday =
  herd.stockWaterClearDay === day ||
  (latest !== undefined && latest.clear && latest.day === day);
if (latest !== undefined && !latest.clear && !clearedToday) return true;
const frozen = (herd.waterQuality?.frozenFraction ?? 0) > 0;
return herd.waterQuality !== undefined && herd.waterReserveL <= 0 && frozen;
```

And in `src/farmbench/tools/registry/water-operations.ts` heater case (and
`src/farmbench/engine/water-operations.ts#installTroughHeater`), stamp
`stockWaterClearDay: clock.day` on the herd after setting `heated: true`, so the
same-day gate is explicitly cleared. Add a regression test that installs the
heater on an empty reserve and asserts the following `water` call returns `OK`.

---

## 2. [Medium] `manage_poultry action=status` misreports the lay multiplier

**What is wrong**

`src/farmbench/tools/registry/poultry.ts:298` computes
`layMultiplier: layerLayMultiplier(batch)`:

- `layerLayMultiplier` takes an optional `clock`; status omits it, so the
  `layerAgeFactor` is always 1 and the seeded onset-of-lay 0.85 is shown as 1.
- The molt 0.15 cap is applied in `layerProductionFactor`, not
  `layerLayMultiplier`; a molting flock reports ~0.94 instead of 0.15.
- The status batch payload has no `moltDay` / `moltRecoveryRemaining` /
  `daysToMolt` fields, so an agent cannot see molt state from the tool.

**Evidence (`runtime-probed`)**

`probes/probe-orientation.seed1.out`:

- fresh flock: observation `eggLay.layMultiplier = 0.85`, status
  `layMultiplier = 1` (delta 0.15).
- after `manage_poultry action=molt`: observation `0.15` with
  `moltRecoveryRemaining: 45`, status `0.94` (shell quality 94), no molt fields.

**Fix**

In `src/farmbench/tools/registry/poultry.ts` import and use
`layerProductionFactor` and `poultryFlockObservation`, and publish the molt
fields:

```ts
const factor = layerProductionFactor(herd, state.clock);
const flock = poultryFlockObservation(herd, state.clock);
return {
  herdId: herd.id,
  head: herd.head,
  moltCount: herd.poultryCycle?.moltCount ?? 0,
  layMultiplier: factor.multiplier,
  photoperiodHours: flock.photoperiodHours,
  daysToMolt: flock.daysToMolt,
  moltRecoveryRemaining: flock.moltRecoveryRemaining,
  batches: (herd.poultryCycle?.batches ?? []).map((batch) => ({
    /* existing fields */
    layMultiplier:
      batch.phase === 'laying' && batch.moltDay !== undefined
        ? 0.15
        : layerLayMultiplier(batch, state.clock),
    moltDay: batch.moltDay ?? null,
  })),
};
```

Also correct the `layerLayMultiplier` docstring (`poultry.ts:671`) to state
that molt suppression is applied by `layerProductionFactor`, not by the
multiplier itself.

---

## 3. [Medium] Layer lighting is free — no cost or energy settlement

**What is wrong**

`src/farmbench/engine/poultry.ts#setLayerLightProgram` (line 558) returns
`costCents: 0` and posts no ledger entry for any light-hours change or held
programme. The stage asks for a real tool with bounded cost; the cost is
identically zero, so maintained (14 h) and short-day (8 h) differ only in
revenue. There is no fixture/energy account touched and the tool response has no
cost field.

**Evidence (`runtime-probed`)**

`probes/probe-light-programme.seed1.out`: `manage_poultry action=light` 8/16/18 h
all return `OK` with `cashDeltaCents: 0`.

**Fix**

Charge the programme through the existing `pay` helper in `poultry.ts` on a real
change (once per batch per day), e.g.:

- add `LAY_LIGHT_COST_CENTS_PER_CHANGE` and `LAY_LIGHT_CENTS_PER_HOUR_ABOVE_BASE`
  constants (say 12 h baseline) and post a `utilities` ledger entry;
- refuse with `INSUFFICIENT_FUNDS` when cash cannot cover it;
- return `costCents` in the successful tool data and echo it in
  `manage_poultry action=light`.

This preserves the light→lay physics; it only prices the lever so the profit
lens has a real trade-off.

---

## 4. [Medium] Shell quality is not derived from feed or health

**What is wrong**

`shellQualityPct` is only written by `startForcedMolt` (−6),
`advanceLayerProgramNight` recovery (+4/night, capped 100),
`compactPoultryBatches`, and `registerPoultryCycle` (100). Nothing in the night
tick or the layer program reads `herd.healthPct` or feed sufficiency into shell
quality. The egg-grade and price path (`eggLotGrade`,
`eggShellQualityMultiplier`) does honour the persisted value, so the lever
exists but is inert except after a molt.

**Evidence (`runtime-probed`)**

`probes/probe-night-write.seed1.out`: after a starved day (health 2, feed
reserve 0) `shellQualityPct` was still 100; a manually persisted 70 produced a
`grade: "B"` lot.

**Fix**

Feed health and nutrition into shell quality on the Night pass. In the laying
branch of `advanceLayerProgramNight` (`poultry.ts:847`) or where `feedSufficiency`
and `nextHealthPct` are known in `livestock-tick.ts`:

```ts
const feedNeed = Math.max(1, herd.head * 0.11);
const feedSufficiency = Math.min(1, (herd.feedReserveKg ?? 0) / feedNeed);
const target = Math.max(
  60,
  Math.min(100, 70 + 0.25 * (herd.healthPct ?? 100) + 10 * feedSufficiency),
);
const nextShell = Math.round(
  (0.9 * (batch.shellQualityPct ?? 96) + 0.1 * target) * 10,
) / 10;
```

Add a regression test asserting low health/starved feed lowers shell quality
(and therefore the settled grade/price) over several nights.

---

## 5. [Low] `enablingAction` suggests `molt` on a healthy laying flock

**What is wrong**

`src/farmbench/engine/poultry.ts#poultryFlockObservation` (line 1044) returns
`manage_poultry action=molt` whenever a layer batch is laying with
`daysToMolt === 0` and `moltRecoveryRemaining === 0`. Every healthy laying flock
meets that, so the observation's `flock.enablingTool` nudges the agent to force a
molt when the flock is at full production. `daysToMolt` is always `0` for a
laying batch, so it does not discriminate.

**Evidence (`runtime-probed`)**: `probes/probe-orientation.seed1.out` — fresh
flock `flock.enablingTool: "manage_poultry action=molt"` at full lay.

**Fix**

Reserve the molt suggestion for an actually mature/late flock (e.g. mature age
> 300 days or in molt) and return `manage_poultry action=status` otherwise; and
make `daysToMolt` a real countdown or rename it in the schema to avoid implying
a due date.

---

## 6. [Low] `collect_eggs` description says no saleable lot is posted

**What is wrong**

`src/farmbench/tools/registry/species-husbandry.ts:48` describes
`collect_eggs (counting only, no saleable lot)`, but the handler
`src/farmbench/engine/species-husbandry.ts#performSpeciesChore` posts an egg
`InventoryLotState` (`eggLotId` at line 423, `productId: 'eggs'` at line 429)
when the chore is performed.

**Fix**

Update the description to
`collect_eggs (collects eggs into one saleable egg lot; once per day)`.

---

## 7. [Info] The stage-4 premise names a function that does not post the lot

**What is wrong**

`advanceLayerProgramNight` (`src/farmbench/engine/poultry.ts:847`) only handles
`rearing → laying` transitions and molt recovery; it does not accrue production
nor create an egg lot. The nightly write is
`productUnitsPerHead` → `updateLivestock` (per tick into `herd.productUnits`),
and the lot is minted by `manage_livestock action=collect` or
`perform_species_chore chore=collect_eggs` (or `autoEggCollection` when a
collector asset is installed).

**Evidence (`runtime-probed`)**: `probes/probe-night-write.seed1.out` — calling
`advanceLayerProgramNight` at Night leaves inventory and product units
unchanged; `collect` then posts exactly one lot (38 eggs, 1,013 c).

**Fix**

No behavioural change is required; clarify the intended seam in the docs (and
this report's stage-4 premise) so operators do not expect a night auto-post. If
a true night auto-post is desired, add it as a bounded Night step that calls the
shared collect authority once per day.

---

## Summary

| # | Severity | Area | File / symbol |
|---|---|---|---|
| 1 | High | Water gate deadlock after heater | `engine/livestock-husbandry.ts#stockWaterOutage`; `tools/registry/water-operations.ts` |
| 2 | Medium | Status readout misstates multiplier/molt | `tools/registry/poultry.ts` (status mapping); `engine/poultry.ts#layerLayMultiplier` doc |
| 3 | Medium | Free lighting | `engine/poultry.ts#setLayerLightProgram` |
| 4 | Medium | Shell quality not fed by health/feed | `engine/poultry.ts#advanceLayerProgramNight` / `livestock-tick.ts` |
| 5 | Low | Misleading `enablingAction` | `engine/poultry.ts#poultryFlockObservation` |
| 6 | Low | Stale chore description | `tools/registry/species-husbandry.ts` |
| 7 | Info | Stage premise vs. actual writer | `engine/poultry.ts#advanceLayerProgramNight` vs collect |

---

## Implementation status

Re-verified after remediation on 2026-12-30. All findings are implemented or
clarified; no finding is blocked.

| # | Severity | Status | Files / symbols | Targeted evidence |
|---|---|---|---|---|
| 1 | High | Implemented and verified | `src/farmbench/engine/livestock-husbandry.ts#stockWaterOutage`; `src/farmbench/engine/water-operations.ts#installTroughHeater`; `src/farmbench/tools/registry/water-operations.ts` heater case | `bun test tests/unit/engine/water-operations.test.ts -t "heating an empty trough"` — pass: heater stamps `waterQuality.heated`, `frozenFraction: 0`, and `stockWaterClearDay`; the following `manage_livestock action=water` returns `OK`. |
| 2 | Medium | Implemented and verified | `src/farmbench/tools/registry/poultry.ts` status mapping; `src/farmbench/engine/poultry.ts#layerLayMultiplier` docstring | `bun test tests/unit/engine/poultry.test.ts` — 18 passed; test "status agrees with the live factor and publishes molt state" proves: status matches `layerProductionFactor`, reports `0.15` during molt, and publishes `moltDay`/`moltRecoveryRemaining`/`daysToMolt`. |
| 3 | Medium | Implemented and verified | `src/farmbench/engine/poultry.ts#setLayerLightProgram`, `#layerLightProgramCostCents`; `src/farmbench/tools/registry/poultry.ts` light action | `bun test tests/unit/engine/poultry.test.ts` — 18 passed; test "light programme changes are priced and unchanged repeats are free" proves: 16 h charges 450 c to `utilities`, repeat is free, insufficient cash returns `INSUFFICIENT_FUNDS`, and fractional/out-of-range hours are rejected. |
| 4 | Medium | Implemented and verified | `src/farmbench/engine/poultry.ts#nextLayerShellQualityPct`; `src/farmbench/engine/livestock-tick.ts#advanceHerdForTick` | `bun test tests/unit/engine/poultry.test.ts` — 18 passed; test "night shell quality follows live health and feed sufficiency" proves: low health/starved feed lowers `shellQualityPct` after Night ticks. |
| 5 | Low | Implemented and verified | `src/farmbench/engine/poultry.ts#poultryFlockObservation` | `bun test tests/unit/engine/poultry.test.ts` — 18 passed; test "healthy young layers point to status, mature layers point to molt" proves: young laying flocks get `daysToMolt > 0` and `action=status`; mature flocks (300 d) get `daysToMolt: 0` and `action=molt`. |
| 6 | Low | Implemented and verified | `src/farmbench/tools/registry/species-husbandry.ts` `perform_species_chore` description | Static source verification: description now says `collect_eggs (collects eggs into one saleable egg lot; once per day)`. |
| 7 | Info | Clarified | `lat.md/livestock.md#Poultry lifecycle and hatchery` | Documentation now states nightly output accrues via `productUnitsPerHead`/`advanceHerdForTick` and collection posts the inventory lot; `advanceLayerProgramNight` remains a phase/molt clock. |
