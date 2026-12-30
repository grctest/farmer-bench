# Findings and fixes

Findings for `prompts/environmental-prompts/52-ambient-humidity-aeration-farmer.md`,
re-derived on 2026-12-28 from current source (`source-verified`) and fixed-seed seed-1
dispatcher probes (`runtime-probed`). Probe outputs are in `probes/`.

Severity ladder: High = blocks the prompt's lens; Medium = misleads or blocks an adjacent
step; Low = incorrect metadata / edge case; Info = balance/calibration note.

---

## 1. [High] Heat-damage dockage is unreachable through the public tool surface

**What is wrong**

The entire heat-damage branch of the lens can never fire in a real play-through:

- `src/farmbench/engine/drying.ts#effectiveDryingAirTempC` (line 2003) returns the crop's
  ceiling when the persisted dryer has no `airTemperatureC` (`corn` 60, `dry_bean` 35).
- `src/farmbench/engine/drying.ts#setDryingAirTempC` (line 2034) clamps every
  `set_drying_temp` request with `Math.min(maxDryingAirTempC, requested)`, so the persisted
  setpoint can never exceed the ceiling.
- `dryBatch` ignores any caller `dryingTempC` (echoed in `ignoredArgs`) and reads the
  persisted/default ceiling.
- Result: `heatDamageShare` (`src/farmbench/engine/drying.ts:2083`) is always 0, grade is
  never `heat_damaged`, and `heatDamageApplied` is never stamped.

**Evidence**

Probe `probe-drying-fuel.seed1.ts`:
- `set_drying_temp temperatureC=90` for corn → `airTemperatureC: 60, capped: true`
- `dry` with caller `dryingTempC: 90` → `heatDamageShare: 0`, `grade: grade_2`,
  `ignoredArgs: ["dryingTempC"]`
- dry bean `temperatureC=90` → applied `35`, `heatDamageShare: 0`, `grade_2`
- Engine-level `heatDamageShare` is live: 75 °C → 0.135, 90 °C → 0.27 (22 %, 6 h).

**Fix**

- In `src/farmbench/engine/drying.ts#setDryingAirTempC`, add an explicit opt-in parameter
  (e.g. `allowOverCeiling?: boolean`) that permits up to 120 °C when the caller passes
  `overCeiling: true` through `manage_storage action=set_drying_temp`
  (`setDryingTemp`, `src/farmbench/tools/registry/storage.ts:2545`). Return `capped: false`
  and the predicted `heatDamageShare` for wet grain.
- Route the generic `heatDamageShare` callers through `cropHeatDamageShare` when a crop id
  is known, so the 60 °C / 35 °C ceilings agree.
- `effectiveDryingAirTempC` already honours a persisted value above the ceiling; no change
  is needed there.
- Add a regression test that drives `set_drying_temp` over the ceiling and asserts
  `heatDamageShare > 0` and grade `heat_damaged` at settlement.

---

## 2. [Medium] Aeration fan-hour cap refusal points at the wrong enabling tool

**What is wrong**

`aerateStorage` (`src/farmbench/tools/registry/storage.ts:1854`) maps refusals like:

```ts
enablingTool: result.reason?.includes('fan')
  ? 'repair_machine'
  : result.reason?.includes('fan-hour cap')
    ? 'get_storage_status'
    : 'manage_storage'
```

The reason `"daily fan-hour cap reached for this lot"` contains `fan`, so it takes the
`repair_machine` branch. The `get_storage_status` branch is dead code.

**Evidence**

Probe `probe-aeration-equilibrium.seed1.ts`: second `manage_storage action=aerate` call on
the same day → `PRECONDITION_FAILED` with
`{reason: "daily fan-hour cap reached for this lot", enablingTool: "repair_machine"}`.

**Fix**

Check the specific reason first:

```ts
const reason = result.reason ?? '';
const enablingTool = reason.includes('fan-hour cap')
  ? 'get_storage_status'
  : reason.includes('fan is out of service')
    ? 'repair_machine'
    : 'manage_storage';
```

Delete the unreachable branch.

---

## 3. [Medium] `refuel_dryer` is unusable on a fresh farm and names a tool that cannot fix it

**What is wrong**

- Opening state has `state.dryer === undefined` (`createRun`, seed 1).
- `manage_storage action=refuel_dryer` → `PRECONDITION_FAILED: no persisted dryer to
  refuel` with `enablingTool: 'build_structure'` (`src/farmbench/tools/registry/storage.ts:643-665`).
- `build_structure` (`src/farmbench/tools/registry/structures.ts:453`) only builds
  `barn`, `machine_shed`, `grain_bin_hopper` and `flower_cooler`; it has no dryer kind.
- The only writer that creates the provisional dryer is
  `setDryingAirTempC` (`manage_storage action=set_drying_temp`).

**Evidence**

Quick probe on seed 1:
- `refuel_dryer` → `PRECONDITION_FAILED` `{enablingTool: "build_structure"}`
- `set_drying_temp 50` → `OK`, `created: true`, `dryerId: "dryer-on-farm"`
- `refuel_dryer` again → `OK`, 370 L / 97.74 gal for 49,950 c

**Fix**

- In `src/farmbench/tools/registry/storage.ts#refuelDryer`, when `state.dryer === undefined`
  create the same provisional dryer that `setDryingAirTempC` creates (or call
  `setDryingAirTempC(state, 'corn', MAX_DRYING_AIR_TEMP_C)` as a base), then top it up.
- If creating is not wanted at the tool boundary, change `enablingTool` from
  `build_structure` to `manage_storage` with `enablingAction: 'set_drying_temp'`.

---

## 4. [Low] `dry` misreports `dryingTempSource` when using the ceiling fallback

**What is wrong**

`dryBatch` always returns `dryingTempSource: 'persisted_dryer_state'`
(`src/farmbench/tools/registry/storage.ts:1556` and `:1782`), even when
`state.dryer` is undefined and `effectiveDryingAirTempC` used the crop ceiling fallback.

**Evidence**

Probe `probe-drying-fuel.seed1.ts`, fresh farm: `dryingTempC: 60`,
`dryingTempSource: "persisted_dryer_state"`, while `state.dryer` was undefined before the
call.

**Fix**

Return `'crop_ceiling_default'` whenever
`typeof persistedDryer?.airTemperatureC !== 'number'`, and reserve
`'persisted_dryer_state'` for a real persisted setpoint.

---

## 5. [Low] Aeration on rewetting air charges the fan for a no-op

**What is wrong**

`aerateGrainLot` (`src/farmbench/engine/drying.ts:2483-2510`) holds the moisture when the
air's equilibrium is wetter than the lot, sets `aerationMode: 'held_rewetting_risk'`, but
still debits `airflowHours × 120 c` to `utilities`/`cash`.

**Evidence**

Probe `probe-aeration-equilibrium.seed1.ts`: 12 % corn on day 276 (RH 84.8, eq 19.58) →
`aerationMode: "held_rewetting_risk"`, `moisturePct: 12` unchanged, `cashDeltaCents: -2880`.

**Fix**

Refuse with `PRECONDITION_FAILED` (`reason: 'aeration air is wetter than the lot...'`)
unless an explicit `force: true` argument is supplied; or skip the ledger debit when
`rewettingRisk` is true. Keep `aerationMode` in the response for observability.

---

## 6. [Low] `set_drying_temp` returns a non-existent tool name

**What is wrong**

`setDryingTemp` success data returns `enablingTool: 'dry_batch'`
(`src/farmbench/tools/registry/storage.ts:2569`), but no tool named `dry_batch` is
registered; the real entry is `manage_storage` with action `dry` / `dry_batch`.

**Fix**

Return `enablingTool: 'manage_storage'` plus `enablingAction: 'dry'`.

---

## 7. [Low] `get_storage_status` omits the persisted aeration stamp

**What is wrong**

After an aeration run, `get_observation.storage.lots[]` exposes
`aerationEquilibriumTargetPct`, `aerationAirTemperatureC`, `aerationRelativeHumidityPct`,
`aerationAirEquilibriumPct` and `aerationFanHoursUsedToday`
(`src/farmbench/engine/observe-views-slices.ts:386-541`), but `get_storage_status`'s
per-lot readout (`src/farmbench/tools/registry/observability.ts:290-315`) exposes only
today's `equilibriumMoisturePct` and wet-holding/mycotoxin fields. The focused storage tool
therefore cannot show what air the lot was last aerated with or how many fan hours remain.

**Fix**

Add those five fields to the `grainLots` projection in `getStorageStatus`
(`src/farmbench/tools/registry/observability.ts:290`), reading the same lot fields.

---

## 8. [Info] Weather-aware aeration is ~6.6× cheaper than fuel drying

**What is wrong (balance, not a bug)**

At 120 c/h fan cost (`AERATION_FAN_COST_CENTS_PER_HOUR`,
`src/farmbench/engine/drying.ts:684`) and the 0.02 gal/bu/point fuel band
(`DRYER_FUEL_GALLONS_PER_BU_PER_POINT`, `src/farmbench/engine/drying.ts:1102`), four 24 h
fan days ($115.20) beat a 76,119 c dryer batch for the same 22→15 point drop
(probe `probe-profit.seed1.ts`). With heat damage unreachable (finding 1), the dryer has no
remaining advantage other than speed (2 h vs 4 days).

**Fix**

Scale fan cost with the lot or bin size (cents/bu/h) rather than a flat hourly rate, or
raise the base rate, so the aeration-vs-drying trade-off is not free. Re-evaluate after
finding 1 makes the over-ceiling dryer a real option.

---

## Related (not defects)

- **Weather-driven humidity is live**: `relativeHumidityForDay`
  (`src/farmbench/engine/weather.ts:558`) varies 36.8–84.8 % across seed-1 days and moves
  the equilibrium from 10.4 % to 19.7 %.
- **Caller-supplied air is ignored at the engine boundary**: `aerateGrainLot` resolves air
  from persisted weather and echoes caller air keys as `ignoredArgs`. The stale note
  "aerateGrainLot still accepts caller-supplied air at the engine boundary" is resolved —
  the input field is retained only for call compatibility and is not read.
- **Aeration equilibrium persistence and expiry are live**: `withAerationMetadata`,
  `expireAerationEquilibria`, and the Night call at `src/farmbench/engine/market-system.ts:552`.

## Suggested fix order

1. Finding 1 (High) — restore the heat-damage trade-off.
2. Findings 2–3 (Medium) — correct refusal guidance and make refueling reachable.
3. Findings 4–7 (Low) — metadata accuracy and readout parity.
4. Finding 8 (Info) — balance after 1.

---

## Implementation status (2026-12-29)

All eight findings below were re-verified against the current `src/` tree and
implemented. Regression coverage lives in
`tests/unit/ambient-humidity-aeration-farmer.test.ts`; fresh dispatcher probe
outputs are in `probes/fixed/` and `probes/probe-overceiling-heat.seed1.out`.

| # | Severity | Status | Files / symbols changed | Evidence |
|---|---|---|---|---|
| 1 | High | Implemented and verified | `src/farmbench/engine/drying.ts#setDryingAirTempC` (over-ceiling opt-in, `overCeiling`, `predictedHeatDamageShare`); `src/farmbench/engine/state/types.ts#DryerAssetState`; `src/farmbench/tools/registry/storage.ts#setDryingTemp` and `estimateStorage`; `src/farmbench/engine/automation-effects.ts` (crop-aware effective temp / `cropHeatDamageShare`); `src/farmbench/tools/registry/infrastructure.ts#dryingHeatShare`; `src/farmbench/tools/input-schema-fallbacks.json` (`overCeiling`) | `tests/unit/ambient-humidity-aeration-farmer.test.ts` ("overCeiling opt-in persists 90 C…", "dry bean keeps its 35 C ceiling…", "estimate reports the predicted heat dockage…"); `probes/probe-overceiling-heat.seed1.out` (`heatDamageShare: 0.09`, grade `heat_damaged`) |
| 2 | Medium | Implemented and verified | `src/farmbench/tools/registry/storage.ts#aerateStorage` refusal mapping now tests `fan-hour cap` before `fan is out of service` | test "the fan-hour cap names get_storage_status…"; `probes/fixed/probe-aeration-equilibrium.seed1.out` (`enablingTool: get_storage_status`) |
| 3 | Medium | Implemented and verified | `src/farmbench/tools/registry/storage.ts#refuelDryer` provisions the provisional dryer when the opening farm has none; leftover refusal points to `manage_storage` / `set_drying_temp` | test "refuel provisions the provisional dryer and fills the tank" (`created: true`, dryer `dryer-on-farm`) |
| 4 | Low | Implemented and verified | `src/farmbench/tools/registry/storage.ts#dryBatch` reports `dryingTempSource: crop_ceiling_default` when no persisted numeric setpoint exists | test "a fresh farm reports the crop ceiling default and an unmetered tank" |
| 5 | Low | Implemented and verified | `src/farmbench/engine/drying.ts#aerateGrainLot` refuses wet-air runs with `PRECONDITION_FAILED` unless `force: true`; `aerateStorage` forwards `force` | test "rewetting air is refused without force and charged only when forced"; `probes/fixed/probe-aeration-equilibrium.seed1.out` (day-276 rewet refused, cash unchanged) |
| 6 | Low | Implemented and verified | `src/farmbench/tools/registry/storage.ts#setDryingTemp` returns `enablingTool: manage_storage`, `enablingAction: dry` | test "overCeiling opt-in persists 90 C…" asserts the guidance; `probes/probe-overceiling-heat.seed1.out` |
| 7 | Low | Implemented and verified | `src/farmbench/engine/drying.ts#aerationStampView` (shared helper); `src/farmbench/engine/observe-views-slices.ts` and `src/farmbench/tools/registry/observability.ts` both project the stamp | test "get_storage_status exposes the persisted aeration stamp" |
| 8 | Info | Implemented and verified (advisory, no threshold change) | No balance constant changed. Over-ceiling drying now gives the speed-vs-heat trade-off that finding 1 restored; aeration remains the cheaper slow path by design | `probes/fixed/probe-profit.seed1.out` (aeration vs drying delta unchanged at 61,159 c); `probes/probe-overceiling-heat.seed1.out` shows the dryer now has a real dockage cost |
| 9 | Low (06-settlement) | Implemented and verified | `src/farmbench/tools/registry/markets-tool-sell-spot.ts` defaults an omitted `quantity` to the resolved lot's remaining bushels, and returns a field-level `quantity` validation error when no lot/quantity exists | tests "a named lot with no quantity sells its remaining bushels" and "an empty sale with no quantity names the missing field" |
| 10 | Low (04-drying) | Implemented and verified | `src/farmbench/tools/registry/storage.ts#dryBatch` surfaces `fuelMetered` | test "a fresh farm reports…" / "a persisted setpoint…" assert false/true |
| 11 | Low (05-heat-damage) | Implemented and verified | `automation-effects.ts` now passes the crop id to `effectiveDryingAirTempC`, `planDryerBatch` and `cropHeatDamageShare`; `infrastructure.ts#dryingHeatShare` accepts `cropId` | test "dry bean keeps its 35 C ceiling…" and existing `enh-slice-05.test.ts` crop-ceiling cases |

### Intentional behavior changes

- `manage_storage action=set_drying_temp` still clamps to the crop ceiling by default;
  `overCeiling: true` is an explicit opt-in up to 120 °C and now returns
  `predictedHeatDamageShare` for a 22% / 6 h reference batch.
- `manage_storage action=aerate` on wetter air is now refused with
  `PRECONDITION_FAILED` instead of charging the fan for a no-op; pass
  `force: true` to run it deliberately.
- `manage_storage action=refuel_dryer` can now create the provisional dryer on an
  opening farm (same profile `set_drying_temp` creates).
- `sell_spot` with a named lot and no `quantity` sells that lot's remaining
  bushels; an empty/unnamed sale without a quantity returns
  `INVALID_SALE { field: 'quantity' }`.

### Pre-existing unrelated failures observed

Two tests in `tests/unit/entity-readiness/equipment-grain-dryer.test.ts`
(`DRYER-006` 40 °C corn heat case, `DRYER-011` source-text case) were already
failing before this report's changes and are outside this report's scope. No
regression test in this report's suite depends on them.
