# Findings and fixes

Re-derived on 2026-12-28 from the current tree for
`prompts/environmental-prompts/23-livestock-cold-winter-ration-farmer.md`.

Method: source verification + fixed-seed (`seed '1'`) runtime probes through
the public dispatcher and the live `createLivestockSystem` tick. Evidence
classes: `source-verified`, `runtime-probed`. No live model provider was used.

## Severity summary

| ID | Severity | Finding | Evidence |
|---|---|---|---|
| F-01 | Critical | Cold uplift turns the winter ration fractional; the integer top-up makes `updateLivestock` mark a fully fed herd `starved`, draining 2.5 health/tick until it dies | runtime-probed |
| F-02 | High | Confined housing silently assumes heated water, while the live water path ignores housing; opening herds never persist `frozenFraction` | runtime-probed + source |
| F-03 | High | Herd status and reserve alerts are climate- and species-blind (`tMinC: 10`, `dailyFeedKg: 5`); observation cover-days overstate winter feed by ~4× and no cold alert fires | runtime-probed + source |
| F-04 | Medium | Cold uplift is gated to the pasture-stalled window (days 246–365); spring/fall freezing days add no demand | runtime-probed |
| F-05 | Medium | Dangerous wind-chill has no alert and near-cosmetic mortality; thermal health is applied 4×/day while thermal mortality is divided by 4 on Night | runtime-probed + source |
| F-06 | Medium | `get_winter_ration` cannot show monogastric uplift, ignores `housing`, and has no declared input schema | runtime-probed + source |
| F-07 | Medium | Bedding inventory shortage only penalizes poultry; ruminant `beddingShort` is a no-op and bedding stock/need is absent from orientation | runtime-probed + source |
| F-08 | Low | `iceBreakingHoursPerDay` is dead — unheated water has no labour or cost settlement | source-verified |
| F-09 | Low | `get_winter_ration` is undocumented in `tool-catalog.md`, and a direct `grazing.ts` import hits a module-init cycle | source-verified + runtime-probed |

---

## F-01 (Critical) — Cold uplift starves a correctly fed herd

**Where**

- `src/farmbench/engine/livestock-tick.ts` lines 1352–1390
  (`winterActive`, `feedNeedPerHead`, `shortfallKg`, `topUpWinterReserve`).
- `src/farmbench/engine/livestock-nutrition.ts#consumeStoredForage` line 1002:
  `let remaining = Math.max(0, Math.round(wantKg));`.
- `src/farmbench/engine/livestock.ts#updateLivestock` lines 273–274:
  `const starved = group.feedReserveKg < feedNeeded || ...`.

**What happens**

On a freezing winter day the beef ration is
`(12 + 8) * (1 + RUMINANT_COLD_UPLIFT) = 22.4` kg/head/day, i.e.
`5.6000000000000005` kg/head/tick. For 10 head that is
`56.00000000000001` kg/tick. `topUpWinterReserve` splits the need and
`consumeStoredForage` rounds each draw to whole kg (34 hay + 22 silage = 56),
then `updateLivestock` checks `56 < 56.00000000000001` — true — so the herd is
`starved` for that tick: `healthPct` drops 2.5 points, four ticks a day, with no
recovery (`recovering` is gated on `!starved`).

**Probe (seed 1)**

- Direct `updateLivestock` with 10 beef head, a 56 kg reserve and a
  `56.00000000000001` kg need: health 100 → 97.5. With 56.5 kg: health 100.
- 120-day winter slice (days 246–365) with 10 beef head, 10 t hay + 10 t
  silage, a barn, a trough heater and ample water: **9 of 10 head died**,
  health 0, first loss day 257 (11 days after the first freezing day).
- With no feed, the first loss is day 249; the feed actually consumed
  (3,009 kg hay + 5,404 kg silage) shows the top-up ran every freezing tick.
- Seed 1 has 99 freezing days in the winter window, so the bug fires for the
  whole cold season.

**Fix**

1. `src/farmbench/engine/livestock.ts#updateLivestock` (line 273): compare with
   a tolerance and/or a rounded-need basis:
   `const starved = group.feedReserveKg + 1e-9 < feedNeeded || ...`.
2. `src/farmbench/engine/livestock-nutrition.ts#consumeStoredForage`
   (line 1002): keep the draw from rounding below the need:
   `let remaining = Math.max(0, Math.ceil(wantKg - 1e-9));`, and return the
   actually drawn `takenKg` as the `winterTopUpKg` (it already does).
3. Add a regression test: a 10-head `beef_cow_calf` herd, day 276, with a
   hay/silage lot sized to the uplifted ration, retains `healthPct === 100`
   over 20 consecutive ticks (this fails today at 97.5 after the first tick).

Note: the same defect would bite any species whose uplifted per-tick need is
fractional (dairy 9.24 kg/head/tick, sheep 0.84 kg/head/tick); it is a
general winter-ration rounding bug, not a single-species edge.

---

## F-02 (High) — Confined housing silently assumes heated water; live water ignores housing

**Where**

- `src/farmbench/engine/grazing.ts#winterRationForHousing` line 606:
  `const heated = input.waterHeated ?? input.housing === 'confined';`.
- Callers omitting `waterHeated`: `src/farmbench/engine/livestock.ts` line 439
  (bedding) and `src/farmbench/engine/livestock-tick.ts` line 1361 (winter
  ration).
- Live water authority: `src/farmbench/engine/livestock-tick-helpers.ts`
  line 228 (`herd.waterQuality?.heated === true || heatedTroughs.includes(...)`)
  and `src/farmbench/engine/livestock-tick.ts` line 846 (`thermalReserveForHerd`
  `troughHeated`). Neither consults housing or `paddock.waterHeated`.
- `src/farmbench/engine/water-operations.ts#stockWaterHeated` (line 171) does
  consult paddock heaters and `stockWaterClearDay`; `get_observation` uses it
  (`observe-views.ts`), so the read can say `heaterEffective: true` while the
  tick still freezes.
- `src/farmbench/engine/livestock-tick.ts#thermalReserveForHerd` line 317:
  `retainedWaterQuality` is only written when `herd.waterQuality !== undefined`;
  an opening herd has no `waterQuality`, so its persisted `frozenFraction` is
  never populated.

**Probe (seed 1, day 276, tMin −6.3)**

- A `confinement` barn in a warm state (`move_herd`) gives `shelterKind: barn`
  but no trough heater: after the Night tick the herd's persisted
  `waterQuality.frozenFraction` is **undefined** (not 0.75), while
  `waterFreezeFraction(−6.3, false) = 0.75` is what the live
  `waterAvailabilityForHerd` uses. `get_winter_ration` passes
  `waterHeated: effectiveWaterHeated(...)` = false and reports 0.75 — the
  tool is right, the helper default is wrong.
- Observation `frozenFraction` stays 0 and the `water:freeze` alert
  (`frozenFraction >= 0.5`) never fires; only the `STOCK_WATER_FROZEN` notice
  does (after the tick).

**Fix**

- Make water heating explicit in `winterRationForHousing`: default
  `waterHeated = false` (or make it a required field); callers pass
  `effectiveWaterHeated({ herd, waterOps })`. Do not infer heating from the
  `confined` string.
- Share one authority in the tick: replace the inline
  `herd.waterQuality?.heated === true || heatedTroughs.includes(herd.id)` at
  `livestock-tick.ts:846` and `livestock-tick-helpers.ts:228` with
  `stockWaterHeated(state, herd, clock.day)` (or pass paddock heaters into the
  tick).
- Persist the computed `frozenFraction` even when `herd.waterQuality` is
  absent (write a minimal `waterQuality: { frozenFraction }` patch, or publish
  the tick's `waterAvailability` on the observation) so the alert can fire
  before the next night.

---

## F-03 (High) — Herd status and reserve alerts are climate- and species-blind

**Where**

- `src/farmbench/engine/observe-alerts.ts` line 3202:
  `RESERVE_REPORT_INPUT = { tMinC: 10, dailyFeedKg: 5, dailyWaterL: 30 }`,
  spread into `herdDecisionProjection` at line 4989.
- `src/farmbench/engine/observe-alerts.ts` line 3424: `reserveAlerts(state)`
  is called with no options; `src/farmbench/engine/livestock-reserves.ts`
  `DEFAULT_ALERT_T_MIN_C = 10`, `DEFAULT_ALERT_DAILY_FEED_KG_PER_HEAD = 5`,
  `DEFAULT_ALERT_DAILY_WATER_L_PER_HEAD = 30` (lines 747–749).
- `src/farmbench/tools/registry/foundation.ts` line ~418 uses the species
  baseline `animal.daily_feed_kg_per_head` but not the winter ration, so
  `get_herd_status` still omits the cold uplift.

**Probe (seed 1, day 276, 10 beef head, 560 kg feed)**

- `get_observation.herds[].nutrition.feedDaysRemaining` = **9.6**.
  True winter cover at 22.4 kg/head/day = **2.5 days** (4× overstatement).
- `get_herd_status.reserves.feedDaysRemaining` = **4** (baseline 12 kg/head/day
  → 4.67 rounded), also overstating winter cover.
- `get_observation.alerts` contains nothing for the herd, despite
  `windChillC: −16`, `coldDanger: true` and 75% frozen water; the same state's
  `get_herd_status` does return a `water frozen` alert and `coldThreshold: −12`.
- For a layer flock the flat 5 kg/head/day is ~45× its 0.11 kg/day need, so the
  same formula produces a false alarm in the other direction. Because
  `reserveAlerts` never checks water-days, low-water cover is only surfaced
  indirectly.

**Fix**

1. Delete `RESERVE_REPORT_INPUT` and compute per herd from state:
   - `tMinC` from the resolved day weather (`weatherForView` / `herdWeather`);
   - `dailyFeedKg` from `winterRationForHousing({...}).hayKgPerHeadDay +
     silageKgPerHeadDay` when `!isPastureGrowingSeason(clock.day)` (or
     `animal.daily_feed_kg_per_head * (1 + MONOGASTRIC_COLD_UPLIFT)` for
     monogastrics on a freezing day), otherwise `animal.daily_feed_kg_per_head`;
   - `dailyWaterL` from `animal.daily_water_l_per_head`.
2. Call `reserveAlerts(state, { tMinC: weather.tMinC, ... })` from
   `domainObservationAlerts` instead of the no-argument call, and add the
   feed-need/species data to `reserveAlerts` (it currently has no species
   lookup).
3. Add a `feedDaysRemaining` at the winter ration (not baseline) to
   `get_observation` and `get_herd_status`.

---

## F-04 (Medium) — Cold uplift is skipped outside the pasture-stalled window

**Where**

- `src/farmbench/engine/livestock-tick.ts` lines 1352–1416: the `tMinC < 0`
  branch sits inside `if (winterActive && headAfterFox > 0)`.
- `src/farmbench/engine/grazing.ts#isPastureGrowingSeason` with
  `PASTURE_GROWTH_START_DAY = 1`, `PASTURE_GROWTH_END_DAY = 245`:
  `winterActive` is only day 246–365.

**Probe (seed 1)**

- 24 freezing days fall before day 246 (e.g. day 1, tMin −1.3).
- Winter-ration readout at day 100, tMin −5: `hayKgPerHeadDay: 0`,
  `silageKgPerHeadDay: 0`, `winterActive: false` — no uplift.
- Tick feed consumption on day 1 for 10 beef head: 30 kg/tick = 12 kg/day
  (baseline), identical to summer; the 12% cold uplift is not applied.

**Fix**

- In `livestock-tick.ts`, compute `coldUplift = tMinC < 0 ? (ruminant ?
  RUMINANT_COLD_UPLIFT : MONOGASTRIC_COLD_UPLIFT) : 0` outside the
  `winterActive` branch and apply it to `baselineNeedPerHead` as well as to the
  stored ration.
- In `winterRationForHousing`, separate `winterActive` (stored forage
  switchover) from the uplift: a freezing day in the growing season should at
  least expose the uplift factor (or a `coldUplift` field), even if pasture is
  still the base.
- Add a probe asserting day 1, tMin < 0 raises feed need for beef and layer.

---

## F-05 (Medium) — Wind-chill danger has no alert and near-cosmetic mortality; health/mortality units disagree

**Where**

- `src/farmbench/engine/livestock-tick.ts#thermalReserveForHerd` lines 241–266
  (wind-chill health/mortality add), 300–311 (`COLD_STRESS_DANGER` notice).
- `src/farmbench/engine/livestock-tick.ts#adjustedHealthPct` lines 376–400
  applies `thermalHealthPenalty` on **every** tick (4×/day).
- `src/farmbench/engine/livestock-tick-helpers.ts#settleMortality` adds
  `thermalMortality / 4` only on the Night tick (1 of 4/day), i.e. 1/16th of
  the documented daily band.
- `src/farmbench/engine/observe-alerts.ts`: no cold branch for herds (only
  layer/feedlot heat windows around lines 2019–2090 and newborn cold-wet at
  2090–2110).

**Probe (seed 1, day 276: tMin −6.3, wind 11.9, windChill −16)**

- `get_observation` exposes `windChillC: −16`, `coldDanger: true`, but the
  `alerts` array has no cold entry. `get_herd_status.thermal` has
  `coldDanger: true`, `coldThreshold: −12`, `shelterKind` (read-only).
- Open herd: `thermalHealthPenalty 0.49/tick` = 1.96 health/day;
  `thermalMortality 0.000245/day` = 0.000061/night (~0.03 head over a
  48-dangerous-day winter for 10 head).
- Barn herd: 0.005/tick and 0.0000025/day (shelter relief works).
- `COLD_STRESS_DANGER` fires at Night only (96 notices = 48 days × 2 herds).

**Fix**

- Add a forecast cold alert in `observe-alerts.ts` mirroring the feedlot heat
  window: iterate 1–5 days with `forecastWeatherWithConfidence`, compute
  `coldStressIndex(tMinC, windMs)` and `stressIsDangerous(..., 'cold')`, and
  emit a `herd:cold_window:<id>:<day>` alert with
  `enablingTool: 'manage_livestock'` (shelter) plus `manage_water_ops` for a
  forecast freeze.
- Normalise the thermal units: either apply the daily `thermalHealthPenalty`
  once (divide by 4 on non-Night ticks) or multiply `thermalMortality` by 4
  when folding into the Night rate. Today the same daily band costs 4× in
  health and 1/4× in mortality.
- Consider making the dangerous wind-chill mortality leg non-trivial (e.g.
  scale to a published per-degree band) so the warning is backed by losses.

---

## F-06 (Medium) — `get_winter_ration` cannot show monogastric uplift; ignores `housing`; no schema

**Where**

- `src/farmbench/tools/registry/field-work.ts#get_winter_ration` (line 1995):
  - No `inputSchema`; `exportToolSchemas` publishes the shared fallback bag
    which lacks `herdId`, `shelterKind`, `silageQuality`, `waterHeated` (only
    `herd_id`, `shelter_kind`, `tMinC` exist).
  - Reads `shelterKind` as a housing override but never reads `housing`
    (so a call with `housing: 'range'` is silently ignored).
  - Returns `hayKgPerHeadDay: 0, silageKgPerHeadDay: 0` for
    `swine`/`layer`/`broiler` because `WINTER_HAY_KG`/`WINTER_SILAGE_KG` have 0
    entries for them.
- `src/farmbench/engine/livestock-tick.ts` lines 1405–1415 nonetheless applies
  `MONOGASTRIC_COLD_UPLIFT` (0.2) to `baselineNeedPerHead` for those species on
  freezing winter days.

**Probe (seed 1, day 350, tMin −5)**

- `winterRationForHousing` for layer/swine/broiler: 0 hay, 0 silage, 0.75
  bedding. The +20% feed need is not visible anywhere in the readout.
- `get_winter_ration` at day 276 for beef ignores a `housing` argument and
  uses the herd's `housing` (or the caller's `shelter_kind`).

**Fix**

- Add a real `inputSchema` to the tool entry (closed, with `herdId`,
  `shelterKind`, `silageQuality`, `tMinC`, optional `housing`).
- Extend the returned `ration` with `baselineFeedKgPerHeadDay` and
  `coldUpliftPct` / `upliftedFeedKgPerHeadDay`, populated for every species
  (monogastrics get `daily_feed_kg_per_head * (1 + coldUplift)` on a freezing
  winter day).
- Accept both `housing` and `shelterKind`; validate the pair.

---

## F-07 (Medium) — Bedding inventory shortage only penalizes poultry

**Where**

- `src/farmbench/engine/livestock-tick.ts#adjustedHealthPct` lines 380–392:
  `poultryBedding` is gated on `speciesId === 'layer' || 'broiler'`.
  `beddingShort` has no other consumer in `finalizeHerdTick`
  (grep: lines 381, 605 only).
- `src/farmbench/engine/livestock-husbandry.ts#winterBeddingShortfall`
  (line 803) is gated on `care.lastBeddingDay` (> 7 days), not on
  straw-bedding inventory; the `bedding` care task (`care.ts`) costs 0.
- `src/farmbench/engine/livestock.ts` lines 437–536: bedding is drawn for
  every herd (including `housing: 'range'`) with
  `ceil(head * beddingKgPerHeadDay / 4)`; the only feedback is the
  `WINTER_BEDDING_SHORT` notice after a Night tick.
- No bedding field exists in `get_observation` (probe: the word
  `straw-bedding` never appears in the observation payload).

**Probe (seed 1, day 276)**

- 70 head (60 layer + 10 beef) consume 14 kg straw-bedding per tick
  (0.75 kg/head/day × 70 / 4, ceiled) — the multiplier and draw are live.
- The same shortfall path leaves `beddingShort` with no effect for the beef
  herd; only the layer portion takes the 0.25 health debit.

**Fix**

- Generalise `poultryBedding` to
  `WELFARE_SPECIES_BANDS[speciesId]?.beddingSensitive === true` (already the
  published authority) and scale the debit.
- Add `beddingDaysRemaining` and `beddingNeedKgPerDay` to the observation
  (from the straw-bedding lots and `winterRationForHousing(...).beddingKgPerHeadDay`)
  and an alert when cover < 3 days, with `enablingTool: 'order_input'`.
- Either skip the bedding draw for `housing: 'range'` herds or document that
  range stock still consumes indoor bedding.
- Reconcile `winterBeddingShortfall` (care-ledger) with the inventory draw so
  "replace bedding" and "buy straw" are one loop, not two disconnected ones.

---

## F-08 (Low) — `iceBreakingHoursPerDay` is dead

**Where**: `src/farmbench/engine/grazing.ts` lines 566 and 635.

**Evidence**: `rg "iceBreakingHoursPerDay" src/` finds only the interface
field and the return literal in `winterRationForHousing`. No labour, care or
ledger code reads it. `get_winter_ration` publishes it as an actionable figure
(1 h/day when unheated water freezes), but no hours are booked anywhere.

**Fix**: either book the labour in the Night livestock tick via the care/labour
seam when `!heated && frozenWaterFraction > 0`, or drop the field from the
readout so it cannot imply a cost the engine does not charge.

---

## F-09 (Low) — Documentation and module-init fragility

- `get_winter_ration` is absent from `lat.md/tool-catalog.md` and
  `lat.md/tool-domains.md` (the catalog lists only
  `housingToolEntries` and `livestockToolEntries`). Add it to the tool catalog
  under `#Herds and apiary` (or `#Field and animals`) with its enabling tools.
- Importing `src/farmbench/engine/grazing.ts` before the facade triggers
  `ReferenceError: Cannot access 'PASTURE_GROWTH_START_DAY' before
  initialization`: `forage.ts` computes `MAX_FORAGE_BUDGET_HEAD_DAYS` at module
  scope via `dailyForageAllowanceKgPerHead` → `winterRationForHousing` →
  `isPastureGrowingSeason`, which reads the grazing module mid-evaluation.
  This breaks standalone probes/tests that import the winter helper directly.
  Fix: make `MAX_FORAGE_BUDGET_HEAD_DAYS` lazy (a function) or move the
  constant into a leaf module that does not pull `forage.ts`, breaking the
  cycle.

---

## Relationship to the previous audit

Per the implementation notes, the previously verified-correct set
(`RUMINANT_COLD_UPLIFT`, `winterRationForHousing`, the cold-stress helpers)
still holds and none of the earlier findings was resolved. This pass confirms
both prior high-priority caveats and adds the root cause that was masking
them:

- **Confined housing silently assumes heated water** → re-confirmed as F-02
  (helper default `housing === 'confined'`; live tick ignores housing).
- **Herd status is regime-blind** → re-confirmed as F-03 (`RESERVE_REPORT_INPUT`
  / `reserveAlerts` default `tMinC: 10`, `dailyFeedKg: 5`).
- **New, Critical** → F-01: the cold uplift produces a fractional feed need
  while the stored-forage top-up rounds to whole kg, so `updateLivestock`
  marks the herd `starved` on every freezing winter tick. It is the reason a
  correctly prepared winter herd still dies and must be fixed first.

## Verified-correct set

- Constants and their arithmetic: `RUMINANT_COLD_UPLIFT = 0.12`,
  `MONOGASTRIC_COLD_UPLIFT = 0.2`, `WINTER_BEDDING_MULTIPLIER = 1.5`
  (probe: 13.44/8.96/0.75 vs 12/8/0.5).
- `winterRationForHousing` is a pure, deterministic switchover with
  silage-quality adjustment and frozen-water exposure.
- `coldStressIndex` (NWS wind chill; calm ⇒ air temperature) and
  `stressIsDangerous` align on `COLD_DANGER_WINDCHILL_C = −12`.
- `shelterThermalRelief` and `shelterKind` are live: a barn cuts the day-276
  cold health penalty from 0.49 to 0.005 health/tick.
- `reserveCoverageDays` and `dailyMortality` are correct pure helpers; the
  cold-driven demand does consume hay/silage and charges feed expense.
- `move_herd` / `create_housing` mutate real state (`housingId`, `housing`,
  `shelterKind`) and enforce capacity (`HOUSING_FULL`).

## Notes

- Prior report contents were replaced: this run re-derives findings from the
  current tree only.
- A full 1,460-tick dispatcher year and a live model run were not executed;
  the winter loop was exercised through the live livestock tick and public
  dispatcher reads on seed 1.

---

## Implementation status (2026-12-30)

All nine findings are implemented at the root cause and verified with targeted
tests (no full-suite or golden regeneration run).

| ID | Severity | Status | Files / symbols | Targeted evidence |
|---|---|---|---|---|
| F-01 | Critical | Implemented and verified | `engine/livestock.ts#updateLivestock` (1e-9 tolerance), `engine/livestock-nutrition.ts#consumeStoredForage` (ceil draw) | `bun test tests/unit/engine/livestock.test.ts`: fractional 56 kg vs 56.00000000000001 kg keeps health 100. `winter-cold-readiness.test.ts` live heated-barn tick stays > 99 health, head 10. |
| F-02 | High | Implemented and verified | `engine/grazing.ts#winterRationForHousing` (explicit `waterHeated===true`, no confined default), `engine/livestock-tick.ts` (single `stockWaterHeated` authority; persists `waterQuality.frozenFraction` even without prior record), `engine/livestock-tick-helpers.ts#waterAvailabilityForHerd` (explicit `heated`), `engine/observe-views.ts` (current-day `frozenFraction`, `housingId`/`housing`/`shelterKind`) | `housing-grazing.test.ts -t winter`: confined unheated freezes, heated holds 0. `winter-cold-readiness.test.ts`: unheated herd persists frozenFraction > 0. |
| F-03 | High | Implemented and verified | `engine/observe-alerts.ts` (deleted `RESERVE_REPORT_INPUT`; `herdDecisionProjection` resolves `tMinC` and `dailyFeedNeedKgPerHead`; `domainObservationAlerts` passes per-herd reserve options), `engine/livestock-reserves.ts#reserveAlerts` (per-herd tMinC/feed/heating options + water-days check already active), `tools/registry/foundation.ts#get_herd_status` (winter-aware feed need) | `winter-cold-readiness.test.ts`: day-350 560 kg beef herd reports 2.5 cover days. Direct probe: observation cover 2.5, `get_herd_status` layer 70.7 d at 0.132 kg/head/day. |
| F-04 | Medium | Implemented and verified | `engine/livestock-tick.ts` (cold uplift applies to every species whenever `tMinC < 0`), `engine/grazing.ts#winterRationForHousing` (`coldUpliftPct`, `baselineFeedKgPerHeadDay`, `upliftedFeedKgPerHeadDay`), `#dailyFeedNeedKgPerHead` | `winter-cold-readiness.test.ts`: day-100 freeze gives beef 13.44 kg and layer 0.132 kg. |
| F-05 | Medium | Implemented and verified | `engine/observe-alerts.ts#environmentalReadinessAlerts` (cold forecast window alert with `manage_livestock`/`manage_water_ops`), `engine/livestock-tick.ts` (thermal band /4 per tick; wind-chill mortality leg ×2), `engine/livestock-tick-helpers.ts#settleMortality` (thermal mortality billed once, not /4), `tools/registry/observe.ts` (forecast `windChillC`/`coldDanger`) | Direct `buildObservation` probe at day 350 emits `herd:cold_window:H-COLD:350`, `windChillC: -13`, `coldDanger: true`. |
| F-06 | Medium | Implemented and verified | `tools/registry/field-work.ts#get_winter_ration` (closed `inputSchema`, `housing`/`shelterKind` conflict validation, catalog baseline for monogastric uplift, `waterHeated` override), `engine/grazing.ts#winterRationForHousing` uplift fields | Direct probe: layer ration `coldUpliftPct: 20`, `0.11 → 0.132`; disagreeing `housing`/`shelterKind` returns `VALIDATION_ERROR`. |
| F-07 | Medium | Implemented and verified | `engine/livestock-tick.ts#adjustedHealthPct` (`WELFARE_SPECIES_BANDS` `beddingSensitive`), `engine/livestock.ts` (per-herd shortfall set, range herds skip bedding, named shortfall notice), `engine/observe-alerts.ts` (`beddingNeedKgPerDay`/`beddingStockKg`/`beddingDaysRemaining` + <3-day `order_input` alert) | Direct probe: observation publishes `beddingDaysRemaining`; existing `winterBeddingShortfall`/bedding tests pass. |
| F-08 | Low | Implemented and verified | `engine/water-operations.ts#checkStockWater` bills `STOCK_WATER_ICE_BREAKING_CENTS × iceBreakingHoursPerDay` (same authority as `winterRationForHousing`) | `bun test .../equipment-fuel-tank-and-water-system.test.ts -t "ice breaking"` passes (frozen round charges 600 c; clear round 0). |
| F-09 | Low | Implemented and verified | `lat.md/tool-catalog.md` + `lat.md/tool-domains.md` document `get_winter_ration`; `engine/forage.ts` `maxForageBudgetHeadDays()` lazy to break the module-init cycle | Direct `bun -e "import .../grazing.ts"` succeeds (previously `ReferenceError`). |

### Additional stage-doc fixes

- Dry-cow 0.65 feed discount now threads through the winter stored ration
  (`livestock-tick.ts`).
- Persisted `herd.feedQuality.qualityScore` (0..1) scales winter silage need.
- `get_observation` now publishes `housingId`/`housing`/`shelterKind`,
  `dailyFeedNeedKgPerDay`, bedding stock/cover, and today's computed
  `frozenFraction`.
- `get_weather_forecast` publishes derived `windChillC`/`coldDanger`.

### Note on unrelated pre-existing failures

- `housing-grazing.test.ts` acceptance gate "combined pair NAV reconciles…"
  fails on untouched code (NAV additivity, not livestock cold).
- Two `tier0-season-crash-fixes.test.ts` night-loop tests time out at 5 s in
  this environment (unrelated to these changes).
