# Findings and fixes

Re-derived on 2026-12-28 from the current tree for
`prompts/environmental-prompts/15-frost-chain-farmer.md`. Evidence classes:
`source-verified` and `runtime-probed` (see [verification.md](verification.md)).

## Severity summary

| Id | Severity | Finding |
|---|---|---|
| FR-01 | High | Frost kill fires on every phase from the daily minimum; the stand dies on the morning tick before the night arm resolves |
| FR-02 | High | `soybean` is absent from `FROST_CROP_HARDINESS_C` and bypasses the planting, harvest and protection gates |
| FR-03 | High | `frostGuardActiveOn` (readout) and agronomy disagree on which guard ordinal protects; observation day is off by one |
| FR-04 | Medium | Arming, planting and harvest gates read regional `dailyWeather`, not the field microclimate |
| FR-05 | Medium | Harvest frost risk is stamped at booking only; frost between booking and completion is not settled |
| FR-06 | Medium | No pre-frost arming alert and no weather in `get_field_status`; the only frost alert is post-damage |
| FR-07 | Medium | No read tool exposes per-crop frost hardiness or tender status before planting |
| FR-08 | Medium | Structural frost buffer is real but negligible on large fields (0.1 °C for 1 acre of 40) |
| FR-09 | Low | `PLANTING_FROST_HARDINESS_C` has no reader in `src/` |
| FR-10 | Low | `invariants-extra.ts` hardcodes the 24-record arm cap instead of importing `MAX_FROST_ARM_RECORDS` |

---

## FR-01 (High) - Frost kill resolves on every phase from the daily minimum, before a night arm can apply

**Severity:** High

**Evidence:** `runtime-probed` (P3, P4); `source-verified`.

**Where:**

- `src/farmbench/engine/agronomy.ts:1896-1925` (whole field) and `:2142-2185`
  (zones): `guardedLastNight` is compared and `frostMinC: frostKillMinC` is
  passed on every tick, with no phase guard.
- `src/farmbench/engine/crop-kill-gates.ts:140` `evaluateCropKillGates`:
  `input.phase` is only used for the flowering-heat day counter; the frost gate
  runs in every phase.
- `src/farmbench/engine/agronomy-field-weather.ts:147-151`: `frostKillMinC` is
  the day's `tMinC` (or the frost floor when a frost event is active).
- `src/farmbench/engine/water-operations.ts:479` `advanceWaterOpsNight` only
  resolves arms at the night tick (`agronomy.ts:1294`).

**Effect:** On seed 1 day 20 (`tMinC=-3.2`), a vegetative corn stand is `failed`
with `deathCause: 'frost'` on the first tick of the day (morning → afternoon).
Arming `manage_water_ops frost` and advancing one day leaves the stand dead and
resolves the guard onto a dead stand. This makes `armFrostProtection` unable to
save an annual stand on the frost day.

**Fix:**

1. In `crop-kill-gates.ts#evaluateCropKillGates`, compute the frost verdict only
   on the night phase:
   `if (input.frostMinC !== undefined && input.phase === 'night') { ... }`
   (or pass `frostMinC: undefined` from `agronomy.ts` outside the night phase).
2. Keep `advanceWaterOpsNight` at the top of the night tick so the resolved arm
   stamps before the gate reads it.
3. Add a regression test that runs all four phases of a cold day with a
   pre-armed frost protection and asserts the stand survives, and a second
   counterfactual test without the arm that asserts it dies.

---

## FR-02 (High) - `soybean` bypasses the planting, harvest and protection gates

**Severity:** High

**Evidence:** `runtime-probed` (P9); `source-verified`.

**Where:**

- `src/farmbench/engine/weather.ts:56` `FROST_CROP_HARDINESS_C` omits `soybean`.
- `src/farmbench/engine/water-rights.ts:1297` `FROST_TENDER_CROPS =
  Object.keys(FROST_CROP_HARDINESS_C)`.
- `src/farmbench/engine/water-rights.ts:1322` `frostPlantingGate` returns
  `gated:false` for soybean.
- `src/farmbench/engine/weather.ts:1546` `frostHarvestGate` returns
  `gated:false` for soybean.
- `src/farmbench/engine/water-rights.ts:1409` `frostProtectionEligibility`
  returns `CROP_NOT_FROST_TENDER` for soybean.
- `src/farmbench/engine/weather.ts:101` `frostHardinessForCrop` falls back to
  the 0 °C default, so the kill gate still fires at 0 °C.

**Effect:** Soybean is the only one of the 17 catalog crops missing from the
single hardiness table. It can be planted into a -3 °C forecast with no
override, harvested into frost with no price risk, and cannot be armed.

**Fix:**

1. Add `soybean: 0` (or a calibrated tender-row value, e.g. `1`) to
   `FROST_CROP_HARDINESS_C` in `src/farmbench/engine/weather.ts:56`. The tender,
   planting, harvest and protection gates then pick it up automatically.
2. Add a guard test asserting every id in `catalog.crops` has an entry in
   `FROST_CROP_HARDINESS_C`, so a new catalog crop cannot silently drop out of
   the frost chain.

---

## FR-03 (High) - Guard predicate mismatch and off-by-one day in the readout

**Severity:** High

**Evidence:** `runtime-probed` (P4); `source-verified`.

**Where:**

- `src/farmbench/engine/water-rights.ts:2102` `frostGuardActiveOn`: returns
  `guardOrdinal === cropDayOrdinal(yearIndex, day) - 1` (previous night).
- `src/farmbench/engine/agronomy.ts:1898-1900` and `:2142-2144`: checks
  `field.frostGuardOrdinal === yearIndex * 365 + day` (same day).
- `src/farmbench/engine/observe-views.ts:5006-5016`: `frostGuard.day = (ordinal
  % 365) + 1` and `armed: frostGuardActiveOn(...)`.
- `src/farmbench/tools/registry/water-operations.ts:360-370`: `frostGuards`
  filtered by `frostGuardActiveOn`.

**Effect:** A guard stamped for day 20 makes `get_observation` and
`manage_water_ops status` report `armed: true` on day 21 (and display
`day: 21`), while agronomy requires ordinal 21 and kills a day-21 stand. Probe
P4 proves the stand dies while the readout says it is armed. An agent cannot
trust the arming state it reads.

**Fix:**

1. Make one predicate authoritative. If the intent is same-night protection
   (`agronomy.ts:1289-1291` comment "an arm works on the same Night it was
   bought"), change `frostGuardActiveOn` to
   `guardOrdinal === cropDayOrdinal(yearIndex, day)` and use it from agronomy,
   observation and status. If the intent is next-day protection, change
   agronomy to call `frostGuardActiveOn` and stamp `frostGuardOrdinal` for the
   day it protects.
2. Fix the display in `observe-views.ts:5011-5012` to
   `yearIndex: Math.floor(ordinal / 365)` and `day: ordinal % 365 === 0 ? 365 :
   ordinal % 365` (or store the display day on the guard record).
3. Add a test asserting `get_observation.frostGuard.armed` matches the kill
   gate's guarded bool for both the same day and the next day.

---

## FR-04 (Medium) - Frost gates resolve regional weather, not the field microclimate

**Severity:** Medium

**Evidence:** `source-verified`.

**Where:**

- `src/farmbench/tools/registry-work-order-planting.ts:180` (planting:
  `dailyWeather(seed, state.clock.day).tMinC`).
- `src/farmbench/tools/harvest-gates.ts:167-180` (`harvestFrostOutcome`:
  `dailyWeather(input.seed, input.state.clock.day).tMinC`).
- `src/farmbench/tools/registry/water-operations.ts:132` and
  `src/farmbench/engine/water-operations.ts:507` (arming eligibility and night
  resolution: `dailyWeather(seed, targetDay).tMinC`).
- Contrast `src/farmbench/engine/agronomy-field-weather.ts:144-151`, which uses
  `weatherForField` and `frostPocketOffsetForProfile` (floor -5.5 °C).

**Effect:** The gates see the county minimum, not the field's local frost
pocket. A field with a cold microclimate can be harvested/planted/armed on a
forecast that should have triggered the gate, and the agent's
`get_field_microclimate.localWeather` reading disagrees with the gate verdict.

**Fix:** Resolve `weatherForField({ seed, climate, yearIndex, day, fieldId,
profile: fieldWeatherProfileForField(field), regional })` in
`plantingFrostAssessment`, `harvestFrostOutcome`, and
`armFrostProtection`/`advanceWaterOpsNight`, and pass its `tMinC` (plus the
frost pocket offset) to the gate. Keep the seeded-outcome authority.

---

## FR-05 (Medium) - Harvest frost risk is stamped at booking only

**Severity:** Medium

**Evidence:** `source-verified`.

**Where:**

- `src/farmbench/tools/registry-work-order-harvest.ts:432-451` and
  `:760-789` compute `frostQualityRisk` at create time and store it in
  `effectData`.
- `src/farmbench/engine/crop-completion-harvest.ts:1385-1389` reads only
  `effectData.frostQualityRisk`; no forecast re-check.

**Effect:** A harvest booked on a warm day and completed on a later frost night
pays no frost factor. Conversely a warm completion after a cold booking still
pays the booked risk (conservative).

**Fix:** At completion, call `harvestFrostOutcome` (or
`frostHarvestGate`) with the completion-day seeded forecast and take
`max(storedRisk, completionRisk)` for `frostQualityRisk`. Add a regression test
that books before the frost and completes after.

---

## FR-06 (Medium) - No pre-frost arming alert; `get_field_status` lacks weather

**Severity:** Medium

**Evidence:** `runtime-probed` (P1); `source-verified`.

**Where:**

- `src/farmbench/engine/observe-alerts.ts:1598-1606`: the only frost alert is
  `crop:frost:<field>` when `frostDamagePct >= 0.2` (post-damage),
  `enablingTool: 'get_field_microclimate'`.
- `src/farmbench/engine/water-operations.ts:1155-1168`: `waterOpsAlerts` only
  warns for an arm whose target day has arrived.
- `src/farmbench/engine/observe-views.ts` `get_field_status` row has no
  `weatherOutlook`.

**Effect:** The agent gets no prompt to arm before a cold night; it must know to
poll `get_weather_forecast` and check each field's tender crop itself.

**Fix:** In `environmentalReadinessAlerts`, read the next-night forecast for
each field with a tender standing crop and push an alert
`field:frost_forecast:<field>` with `enablingTool: 'manage_water_ops'` when
`forecastMinC <= hardiness + FROST_PROTECTION_FORECAST_BUFFER_C` and no arm is
pending. Also add `weatherOutlook` (settled + forecast tMinC) to the
`get_field_status` row in `registry/observability.ts`.

---

## FR-07 (Medium) - No read tool exposes per-crop frost hardiness

**Severity:** Medium

**Evidence:** `runtime-probed` (P1); `source-verified`.

**Where:** `src/farmbench/tools/registry/observability.ts:1824`
`get_crop_guide` returns windows/GDD/harvest detail but no
`frostHardinessC`; `observe-views.ts:5117` only exposes hardiness for a standing
crop.

**Effect:** An agent choosing a rotation cannot compare frost tolerance before
planting, nor check which crops `FROST_TENDER_CROPS` gates.

**Fix:** Publish `frostHardinessC: frostHardinessForCrop(cropId)`,
`frostTender: isFrostTenderCrop(cropId)` and
`hardinessProvisional: frostHardinessIsProvisional(cropId)` in the
`get_crop_guide` response, and list the crop ids in the observation catalogue.

---

## FR-08 (Medium) - Structural frost buffer is negligible on large fields

**Severity:** Medium

**Evidence:** `runtime-probed` (P8).

**Where:** `src/farmbench/engine/protected-cultivation.ts:86-145`
(`FROST_BUFFER_C`, `frostBufferC`, `protectedCoverShare`) and
`MAX_PROTECTED_STRUCTURES = 20` (`:73`).

**Effect:** A 6,000,000-cent greenhouse on the 40-acre starter field gives a
0.1 °C frost buffer (1 acre / 40 × 4 °C) and a 0.875% yield lift; the maximum
40-acre buffer is 2 °C. The agent can pay millions for a buffer that cannot
clear the 2.2 °C kill ramp for corn unless the whole field is covered.

**Fix:** Either (a) allow a protected structure to cover a configurable number
of acres at proportional capital cost (e.g. `coveredAcres` input or repeated
purchase with no 20-structure ceiling for cover), or (b) publish the effective
`frostBufferC` and the maximum attainable buffer in
`get_protected_structure_status` / `get_field_status` so the decision is
informed, and cap the promise at what 20 structures can deliver.

---

## FR-09 (Low) - `PLANTING_FROST_HARDINESS_C` has no reader

**Severity:** Low

**Evidence:** `source-verified` (`rg` shows only the declaration at
`water-rights.ts:1305`).

**Where:** `src/farmbench/engine/water-rights.ts:1305`.

**Fix:** Either use it inside `frostPlantingGate` (replacing the
`frostHardinessForCrop(input.cropId)` call) or remove the dead compatibility
alias. If it is a published public API, document the consumer.

---

## FR-10 (Low) - Hardcoded 24-record cap in invariants

**Severity:** Low

**Evidence:** `source-verified`.

**Where:** `src/farmbench/engine/state/invariants-extra.ts:1464` uses the
literal `24`; `src/farmbench/engine/water-operations.ts:79` defines
`MAX_FROST_ARM_RECORDS = 24`.

**Fix:** Import `MAX_FROST_ARM_RECORDS` into `invariants-extra.ts` and compare
against it so the invariant and the gate cannot drift.

---

## Resolved since the earlier audit (not re-raised)

- **Single hardiness authority**: `FROST_TENDER_CROPS` is derived from
  `FROST_CROP_HARDINESS_C`, and `crop-kill-gates` uses
  `frostHardinessForCrop`. Resolved (except FR-02's soybean gap).
- **Guard survival factor as an unconditional penalty**: probe P5 shows a guard
  on a warm night leaves `cumulativeQuality` identical (FB-11-02
  `Math.max(gradedFrostFactor, frostSurvivalFactor)`). Resolved.
- **`frostHarvestGateForField` with no production caller**: now called from
  `registry/perennial-blocks.ts:408`. Resolved.
- **Perennial-block harvest frost gate**: the block harvest path now returns
  `FROST_BEFORE_COMPLETION` via `frostHarvestGateForField`. Resolved.
- **Arm records never pruned**: `retainedFrostArms` drops records past their
  ordinal; probe P7 shows `frostArms` empty two days later. Resolved.
- **Per-night arm cap**: `MAX_FROST_ARMS_PER_NIGHT = 4` is enforced with
  `CAPACITY_EXCEEDED`. Resolved.

## Regression coverage to add

- Positive and negative tests for FR-01 (cold day with/without an arm across
  all four phases).
- A catalog-completeness test for FR-02 (`every catalog crop has hardiness`).
- A readout-vs-gate parity test for FR-03.
- A microclimate-vs-regional test for FR-04.
- A booking-then-frost-completion test for FR-05.
- A forecast-to-arming alert test for FR-06.
- A `get_crop_guide` hardiness-exposure test for FR-07.

---

## Implementation status (2026-12-30)

Every finding in this report is implemented at the root cause and verified
with targeted unit tests. The 2026-12-28 probe ledger above is retained as
historical pre-implementation evidence.

| Finding | Severity | Status | Files / symbols | Targeted test evidence |
|---|---|---|---|---|
| FR-01 | High | Implemented and verified | `src/farmbench/engine/crop-kill-gates.ts#evaluateCropKillGates` (frost verdict now runs only when `phase === 'night'`; an omitted phase keeps the legacy direct-call verdict) | `tests/unit/engine/frost-chain-readiness.test.ts` — "FR-01" day phases skip the verdict; unguarded night dies; same-night arm survives all four phases |
| FR-02 | High | Implemented and verified | `src/farmbench/engine/weather.ts#FROST_CROP_HARDINESS_C` (`soybean: 0`) | `frost-chain-readiness.test.ts` — every catalog crop has a hardiness row; soybean planting/harvest/protection gates trigger |
| FR-03 | High | Implemented and verified | `src/farmbench/engine/water-rights.ts#frostGuardActiveOn` (same-night ordinal); `src/farmbench/engine/agronomy.ts` both kill paths call it; `src/farmbench/engine/observe-views.ts` guard `yearIndex`/`day` decode `(ordinal-1)` | `frost-chain-readiness.test.ts` "FR-03"; updated predicate tests in `tests/unit/w3-land-water.test.ts`, `tests/unit/final-assets-water.test.ts`, `tests/unit/engine/enh-weather-calibration.test.ts` |
| FR-04 | Medium | Implemented and verified | `src/farmbench/tools/registry-work-order-planting.ts#plantingFrostAssessment`, `src/farmbench/tools/registry/water-operations.ts` frost eligibility, `src/farmbench/engine/water-operations.ts#advanceWaterOpsNight` all resolve `weatherForField` + `fieldWeatherProfileForField` | `frost-chain-readiness.test.ts` "FR-04" — a cold frost pocket lowers the arming-night forecast below the regional reading and changes the survival factor |
| FR-05 | Medium | Implemented and verified | `src/farmbench/engine/crop-completion-harvest.ts` completion re-runs `frostHarvestGate` on the completion-day field forecast and takes `max(storedRisk, completionRisk)` | `frost-chain-readiness.test.ts` "FR-05" — a warm booking completed on a cold day is priced; stored risk is preserved on a warm day |
| FR-06 | Medium | Implemented and verified | `src/farmbench/engine/observe-alerts.ts#environmentalReadinessAlerts` (`field:frost_forecast:<field>`, `enablingTool: manage_water_ops`); `src/farmbench/tools/registry/observability.ts#get_field_status` (`weatherOutlook`) | `frost-chain-readiness.test.ts` "FR-06..FR-08" alert and field-status tests |
| FR-07 | Medium | Implemented and verified | `src/farmbench/tools/registry/observability.ts#get_crop_guide` (`frostHardinessC`, `frostTender`, `hardinessProvisional`) | `frost-chain-readiness.test.ts` "FR-06..FR-08" `get_crop_guide` hardiness test |
| FR-08 | Medium | Implemented and verified | `src/farmbench/tools/registry/crop-animal-expansion.ts#get_protected_structure_status` (`maxFrostBufferC`, `structureCapacity`); `get_field_status` (`frostBufferC`, `maxFrostBufferC`) | `frost-chain-readiness.test.ts` "FR-06..FR-08" buffer/ceiling tests |
| FR-09 | Low | Implemented and verified | `src/farmbench/engine/water-rights.ts#frostPlantingGate` reads `PLANTING_FROST_HARDINESS_C` (no zero-reader symbol) | `frost-hardiness-authority.test.ts` planting/protection parity tests |
| FR-10 | Low | Implemented and verified | `src/farmbench/engine/state/invariants-extra.ts#assertWaterOpsState` imports `MAX_FROST_ARM_RECORDS` | invariant test path via `water-operations.test.ts` (resolved arms pruned) |
| Profit / lens | High (07-profit verdict) | Implemented and verified | `src/farmbench/runner/lifecycle-drivers-environmental.ts#frostChainLens` replaced the zero-delta `cropLens`; careful arm pays `FROST_PROTECTION_COST_CENTS` via a ledger entry and carries a same-night guard, control arm is unguarded | `runLensCounterfactual('frost-chain-farmer','1')` → `deltaCents: 2542034`, `pass: true` |
| Capacity readout (06 gap 5) | Low | Implemented and verified | `src/farmbench/tools/registry/water-operations.ts` status now publishes `frostArmCapacity.pendingByTargetDay` | exercised by `enh-slice-10.test.ts` frost-capacity test |

### Intentional value / behavior notes

- FR-01 changes frost-kill timing from "every phase" to "night only". A stand
  that was previously killed on the morning tick now survives until the night
  tick, which is the point of the fix; any golden season hash produced before
  this change will legitimately differ.
- FR-05 adds a completion-day frost haircut to harvest settlement. Existing
  harvest completions that fall on a cold day for a tender crop now carry the
  frost price factor even when the booking was warm; golden settlement values
  for such harvests will differ. Golden hashes were not regenerated.
- Test hygiene: `tests/unit/engine/frost-hardiness-authority.test.ts` used
  `'corn'` as an "unlisted" crop id (corn is listed in the table); changed to
  `'unlisted_test_crop'` to restore the test's intent.
- `get_climate` year-zero regime preview was already present in the tree
  (`climateRegimeForYear` / `advanceClimateState` preview) and needed no change.
- Caller-supplied `forecastMinC` for arming eligibility remains accepted (the
  night outcome still uses seeded field weather); documented as wasted-spend
  only, not a defect.
- Design boundary (04-harvest-grade-gate item 1): the harvest frost gate prices
  a value factor (`1 - qualityRisk`) rather than rewriting a named grade band.
  The finding's concrete fixes (FR-04/FR-05) are implemented; a named-grade
  rewrite would change grade semantics across settlement and is not part of the
  report's proposed fixes.
- Design boundary (07-profit item 2): seed 1 year 0 still rolls no `frost`
  event. Frost kill is driven by the daily temperature minimum, not by the
  event-catalog row, and the repaired `frost-chain-farmer` lens now exercises
  the real cold-night kill path on the opening seed (delta 2,542,034 cents)
  without altering the global event RNG or golden hashes.
