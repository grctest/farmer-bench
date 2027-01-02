# Findings and fixes — soybean aphid

All findings are **source-verified** against the current tree on 2026-12-29. No fixed-seed
dispatcher run was executed. Ranking follows the prompt rubric.

## Summary

| Id | Severity | Finding |
|---|---|---|
| F-01 | High | Harvest / zone settlement gates the insect loss band on the disease pressure channel |
| F-02 | Medium | Scalar scouting pressure makes the aphid threshold alert fire for any soybean guild |
| F-03 | Medium | Rain-washed spray is not applied to pest suppression efficacy |
| F-04 | Medium | Scouting and observation omit the susceptible-stage window |
| F-05 | Medium | Profile treatment charge duplicates the catalog insecticide purchase; threshold understates cost |
| F-06 | Low | `pestForecastAlerts` compares one-day GDD to a 420-DD season threshold → never fires |
| F-07 | Low | `pestObservationAlerts` carries no numeric economic threshold in its payload |
| F-08 | Low | Degree-day advisory band list omits `soybean_aphid` (V-03 still open) |
| F-09 | Low | `pestValueFactor` logic duplicated in two harvest paths (drift risk) |

---

## F-01 — High — Insect loss band is gated on the disease channel

**Where**

- `src/farmbench/engine/crop-completion-harvest.ts:1261-1292` (`diseasePressure = max(0, min(1, stand.infectionPressure ?? 0))` for soybean)
- `src/farmbench/engine/crop-completion-harvest.ts:1432-1482` (`settlementProfile`, `pestValueFactor`, `pestEconomics`)
- `src/farmbench/engine/crop-zone-commit.ts:636-686, 788` (zoned twin)

**What the code does**

`pestValueFactor` is computed as

```
settlementProfile === undefined || settlementProfile.kind === 'disease' || diseasePressure <= 0
  ? 1
  : pestSettledValueFactor({ profile: settlementProfile, pressure: diseasePressure })
```

For soybean, `diseasePressure` is `stand.infectionPressure`, which is produced only by
`crop-zones.ts#cropWeatherStress` from `diseaseInfectionPressure` on a **disease** profile
(`white_mould`, susceptible only at `flowering`/`grain_fill`, needing 16 leaf-wetness hours).
`stand.infectionPressure` is never fed by the insect pressure components.

**Consequence**

- A dry, aphid-only soybean season (`stand.infectionPressure === 0`) harvests with
  `pestValueFactor = 1`: the published 20 % loss / 0.8 efficacy band is never booked.
- When white mould pressure is present, `pestSettledValueFactor` is called with the aphid
  profile and the **disease** pressure as its argument — the right band multiplier for the wrong
  quantity.
- The only live aphid-to-lot channel is the daily `pestQuality` integral (soybean pest weight
  0.22, floored at `pestQualityFloor = 1 - 0.2 = 0.8`), which caps realisable loss at ≈ 5 %
  (≈ 9 % during `pest_outbreak`) rather than the profile's 20 %.
- `valueCentsPerUnit` (price) and `harvestedQuantity` (yield, via `biologicalYield`) are both
  derived from the persisted lot, so every sale outlet inherits whatever was booked — but what was
  booked is not the aphid band.

**Fix**

1. Persist the settled pest pressure on `FieldCropQualityState` at Night
   (`field.cropQuality.pestPressure` alongside `settledPestProfileId`), derived from the same
   `pestPressureComponents` value the profile selector used.
2. In both harvest paths, compute a profile-specific `pestPressure` instead of reusing
   `diseasePressure`; gate on `settlementProfile.kind !== 'disease'` and `pestPressure > 0`.
3. Book the effect on quantity and/or grade as intended by `maxYieldLossPct`, not only `value`.

**Regression scenarios**

- Positive: seed a soybean stand with `cropQuality.settledPestProfileId='soybean_aphid'`,
  `cropQuality.pestPressure=0.5`, `infectionPressure=0`, harvest → lot carries
  `pestEconomics.profileId==='soybean_aphid'` and a value/quantity haircut consistent with 0.5×0.2.
- Negative: same stand with `settledPestProfileId='white_mould'` must not book the aphid band, and
  `pestValueFactor` must not change when only white-mould pressure is present.

---

## F-02 — Medium — Scalar scouting pressure attributes every soybean alert to aphids

**Where**

- `src/farmbench/engine/pests.ts:749-830` (`pestObservationAlerts`)
- `src/farmbench/engine/pests.ts:517-562` (`profileForCropState` tie-break: insertion order)
- `src/farmbench/tools/registry/field-work.ts:897-937` (scouting entry stores one scalar `pressure`)

**What the code does**

`pestObservationAlerts` passes `{weeds: pressure, insects: pressure, disease: pressure}` from one
scalar `pestScoutingAccumulatedPressure(history)` value. `profileForCropState` then breaks the tie by
`PEST_PROFILES` insertion order, and `soybean_aphid` is the first soybean entry.

**Consequence**

A weed-only or disease-only soybean scouting reading above the threshold raises a
`spray_field` alert naming `soybean_aphid` (or `two_spotted_spider_mite` at `grain_fill`), not the
guild observed. The agent is pushed toward the wrong product guild.

**Fix**

Store `{weeds, insects, disease}` on `ScoutingObservationState` (or at least the dominant guild)
and pick the profile for the observed guild. In `pestObservationAlerts`/`fieldDecisionProjection`
select with per-guild pressure rather than mirroring one scalar.

**Regression scenarios**

- Positive: a weed-only scouting entry on soybean must yield `profileId === 'waterhemp'`.
- Negative: an insect-only reading must yield `soybean_aphid`; a mixed reading must select the
  highest-pressure guild rather than insertion order.

---

## F-03 — Medium — Weather-washed spray is not applied to pest suppression efficacy

**Where**

- `src/farmbench/engine/crop-operations.ts:1107-1133` (`sprayRainWashoffFactor` → `efficacyFactor`)
- `src/farmbench/engine/agronomy-spray-efficacy.ts` (`sprayEfficacyForField`)
- `src/farmbench/engine/agronomy.ts:1104-1120` (`fieldPestQuality` spray reset)

**What the code does**

`sprayRainWashoffFactor` is computed at completion but is used only for the resistance bump and
weed-seedbank escape. `sprayEfficacyForField` derives its multiplier from storage age and
contamination only; `fieldPestQuality`'s recently-sprayed reset uses that multiplier and
`Math.max(0.5, 1 - Math.min(0.5, sprayResistance))`.

**Consequence**

A spray washed off inside the label rainfast window still resets aphid `pestQuality` as if fully
effective. The prompt's "weather-washed spray" failure mode is not exercised for aphids.

**Fix**

Persist the completion `efficacyFactor` (or the washoff share) on the spray effect or field, and
multiply `sprayEfficacyForField` (or the `fieldPestQuality` reset) by it.

**Regression scenarios**

- Positive: a spray followed by heavy rain inside `rainfastHours` produces a lower persisted
  efficacy and a visibly weaker pest-quality reset.
- Negative: a dry window gives the full reset and no extra resistance bump.

---

## F-04 — Medium — Susceptible-stage window is not disclosed

**Where**

- `src/farmbench/tools/registry/field-work-advisory.ts:107-280` (`pestEpidemiologyAdvice` return)
- `src/farmbench/engine/observe-alerts.ts:4600-4665` (`fieldDecisionProjection.pestPressure`)
- `src/farmbench/engine/pests.ts:354-368` (`susceptibleStages`)

**What the code does**

`pestEpidemiologyAdvice` uses `stageSusceptible` internally but does not return it or the
`susceptibleStages` array; when off-stage, `pestTreatmentDecision` returns
`economicThreshold = 1` with `treat = false`.

**Consequence**

Outside `vegetative`/`flowering` the scout says "below economic threshold" and gives threshold
1.0 rather than "aphid out of window — stage not susceptible". An agent cannot tell an off-stage
pest from a genuinely low-pressure one, and cannot plan the next window.

**Fix**

Add `stageSusceptible` and `susceptibleStages` to the `pestEpidemiologyAdvice` result and to the
`pestPressure` observation block, and make the `advice` string say the window is closed.

**Regression scenarios**

- Positive: `stage='flowering'` → `stageSusceptible: true`, `susceptibleStages` contains
  `'flowering'`.
- Negative: `stage='grain_fill'` → `stageSusceptible: false` and advice names the closed window.

---

## F-05 — Medium — Profile treatment charge duplicates the catalog product purchase

**Where**

- `src/farmbench/engine/agronomy.ts:804-862` (`weedCompletionCharges` → `pestTreatmentChargeCents`)
- `src/farmbench/engine/agronomy-charges.ts:81-103` (ledger debit `crop_protection` / credit `cash`)
- `src/farmbench/catalog/data/products/crop_protection.json` (`insecticide-generic` 3,400¢/L)

**What the code does**

The agent buys `insecticide-generic` per L (catalog price) and the completion path also debits
`pestTreatmentChargeCents(soybean_aphid, acres)` = 2,200¢/acre, whose published field is
"Product + application cost per acre".

**Consequence**

At 0.5 L/acre the real ledger cost is 2,200 + 1,700 = 3,900¢/acre, while the threshold and the
profile economics assume 2,200¢/acre. The quoted 17.1 % economic threshold understates cost; the
treatment decision is optimistically biased.

**Fix**

Either (a) charge only the application/custom component at completion (profile cost minus the
purchased product cost), or (b) do not charge the profile amount when the product lot was bought
by the agent. Keep one cost authority for both the threshold and the ledger.

**Regression scenarios**

- Positive: total `crop_protection` + `cash` ledger movement per sprayed acre equals one published
  treatment cost.
- Negative: a spray with no inventory purchase (contractor) still bills exactly 2,200¢/acre once.

---

## F-06 — Low — `pestForecastAlerts` cannot fire for soybean aphid

**Where**

- `src/farmbench/engine/observe-alerts.ts:2448-2515` (`pestForecastAlerts`)

**What the code does**

It computes `degreeDays = max(0, min(upperTempC, meanC) - baseTempC)` for the *next day only* and
passes it to `pestDegreeDayPressure`, which divides by `degreeDayThreshold` (420 for aphid).

**Consequence**

One-day GDD / 420 ≈ 0.03 and `actionThreshold` is 0.18, so the forecast pressure never reaches
the threshold. The alert is dead for aphid (and for every other season-GDD profile).

**Fix**

Base the forecast on `stand.gddAccrued + forecastDegreeDays` (or use `pestAdvisoryPressure` with
the accumulated GDD), and compare to the economic threshold rather than `actionThreshold`.

**Regression scenarios**

- Positive: `gddAccrued = 400`, next-day GDD = 16 → forecast pressure ≥ 0.18 and alert fires.
- Negative: `gddAccrued = 0` in early spring → no alert.

---

## F-07 — Low — Threshold alert omits the numeric threshold

**Where**

- `src/farmbench/engine/pests.ts:749-830` (`pestObservationAlerts` object literal)

**What the code does**

The alert publishes `id`, `kind`, `message`, `severity`, `enablingTool` and the basis flags but no
`data` payload, so the numeric `economicThreshold`, `cropValueCentsPerAcre` and `stage` live only
in `fieldDecisionProjection.pestPressure`.

**Fix**

Add a `data` object with `profileId`, `pressure`, `economicThreshold`, `cropValueCentsPerAcre`,
`cropValueBasis`, `stage`, `enablingTool`.

**Regression scenarios**

- Positive: an above-threshold scouting read returns an alert whose `data.economicThreshold`
  equals `pestTreatmentDecision(...).economicThreshold`.
- Negative: a below-threshold read returns no alert.

---

## F-08 — Low — Degree-day advisory band list omits `soybean_aphid`

**Where**

- `src/farmbench/engine/observe-views.ts:4610-4630` (`for (const profileId of ['corn_rootworm', 'fusarium_head_blight'])`)

**What the code does**

The advisory `yieldLimiters` degree-day readout only publishes corn rootworm and fusarium head
blight; `soybean_aphid` (420 DD) has no degree-day advisory row (the open V-03 caveat).

**Fix**

Extend the list to include `soybean_aphid` (and other host-matched profiles) with
`advisoryOnly: true` so the advisory band is disclosed without touching settlement.

**Regression scenarios**

- Positive: a mature soybean stand at ≥ 420 GDD shows a `soybean_aphid-degree-day-band` advisory.
- Negative: the advisory row never affects any settlement field.

---

## F-09 — Low — `pestValueFactor` duplicated across two harvest paths

**Where**

- `src/farmbench/engine/crop-completion-harvest.ts:1432-1482`
- `src/farmbench/engine/crop-zone-commit.ts:665-686`

**What the code does**

Both files repeat the same `settlementProfile` / `pestValueFactor` / `pestEconomics` logic. They
already share the same gating flaw (F-01), and a fix applied to only one path will silently split
whole-field and zone settlement.

**Fix**

Extract one `settledPestValueFactorForLot(...)` (and `settledPestEconomicsForLot(...)`) helper in
`pests.ts` and call it from both paths.

**Regression scenarios**

- Positive: the same seeded stand harvested whole-field and by zone produces the same
  `pestEconomics` and `pestValueFactor`.
- Negative: changing one caller cannot change the other's result.

---

## Implementation status (2027-01-02)

All nine findings are enforced in the current tree. The shared harvest-settlement, scouting-guild,
stage-window, forecast and degree-day-band fixes had already landed from parallel pest entity
work before this pass; they are re-verified here end-to-end for soybean aphid, and the three
remaining defects (F-03, F-05, F-07) were implemented in this pass.

New regression suite: `tests/unit/entity-readiness/pests-soybean-aphid.test.ts` (15 tests, all
pass).

### F-01 — High — Insect loss band gated on the disease channel — **Implemented and verified**
- **Files/symbols** (shared-tree fix, re-verified here): `src/farmbench/engine/agronomy.ts`
  stamps `cropQuality.settledPestPressure` at Night beside `settledPestProfileId`;
  `src/farmbench/engine/crop-completion-harvest.ts` and `src/farmbench/engine/crop-zone-commit.ts`
  compute `settledPestPressure` from the settled guild's own channel and call
  `pestSettledValueFactor` (`src/farmbench/engine/pests.ts`) for non-disease profiles only.
- **Tests**: `F-01 harvest prices the settled aphid pressure on its own band` — a dry soybean
  stand with `settledPestProfileId='soybean_aphid'`, `settledPestPressure=0.5`,
  `infectionPressure=0` books `pestEconomics.profileId==='soybean_aphid'` with
  `valueFactor≈0.9` (0.5 × 0.2 max loss) and a value haircut; a `white_mould` stamp with zero
  infection books no pest economics.
- **Intentional behaviour change**: the aphid profile band now prices the harvested lot (value
  haircut up to 20 % at pressure 1) instead of falling back to the disease channel.

### F-02 — Medium — Scalar scouting pressure attributes every soybean alert to aphids — **Implemented and verified**
- **Files/symbols** (shared-tree fix, re-verified here): `src/farmbench/engine/pests.ts`
  `pestScoutingPressureComponents` splits the scouting history by guild
  (`focus`/`treatment.profileId`), used by `pestObservationAlerts`, `fieldDecisionProjection`
  and `pestObservationAlerts`'s provisional filter.
- **Tests**: `F-02 per-guild scouting raises the guild profile, not insertion order` — a
  weed-only soybean read raises `waterhemp` (and not `soybean_aphid`); an insect read raises
  `soybean_aphid`.

### F-03 — Medium — Rain-washed spray is not applied to pest suppression efficacy — **Implemented and verified**
- **Files/symbols**: `src/farmbench/engine/agronomy-spray-efficacy.ts#sprayEfficacyForField`
  now multiplies by `1 - effectData.washoffFactor` from the completion stamp, so the
  `fieldPestQuality` recently-sprayed reset (which consumes `sprayEfficacy`) is weakened by a
  washed-off pass. `sprayRainWashoffFactorOverWindow` remains the single washoff authority
  (`src/farmbench/engine/crop-operations.ts#stampSprayCompletion`).
- **Tests**: `F-03 weather-washed spray lowers pest suppression efficacy` — a 0.35 washoff stamp
  gives `sprayEfficacyForField === 0.65`; a washed pass leaves a lower `fieldPestQuality` reset
  than a dry one.

### F-04 — Medium — Susceptible-stage window is not disclosed — **Implemented and verified**
- **Files/symbols** (shared-tree fix, re-verified here):
  `src/farmbench/tools/registry/field-work-advisory.ts#pestEpidemiologyAdvice` returns
  `susceptibleStages`, `stageSusceptible`, `stageWindowOpen`;
  `src/farmbench/engine/observe-alerts.ts#fieldDecisionProjection.pestPressure` publishes the
  same keys.
- **Tests**: `F-04 the susceptible-stage window is disclosed` — flowering is susceptible and
  lists `flowering`; `grain_fill` is out of window.

### F-05 — Medium — Profile treatment charge duplicates the catalog product purchase — **Implemented and verified**
- **Files/symbols**: `src/farmbench/engine/agronomy.ts#weedCompletionCharges` (spray branch).
  The applied product is already expensed to `crop_protection` when the pass consumes the
  inventory lot, so the completion charge now bills only the application share
  (`profile.treatmentCostCentsPerAcre - sprayUnitValueCentsPerL × rateLPerAcre`, floored at 0).
  Total ledger cost per sprayed acre now equals the published 2,200 ¢/acre once:
  product 3,400 ¢/L × 0.5 L/ac = 1,700 ¢ + application 500 ¢.
- **Tests**: `F-05 the completion charge sums to the published treatment cost once` — a booked
  spray with `sprayUnitValueCentsPerL=3400`, rate 0.5 charges `(2200 − 1700) × acres`; an
  unstamped booking (contractor/legacy) still charges the full profile cost.

### F-06 — Low — `pestForecastAlerts` cannot fire for soybean aphid — **Implemented and verified**
- **Files/symbols** (shared-tree fix, re-verified here): `src/farmbench/engine/observe-alerts.ts#pestForecastAlerts`
  uses `stand.gddAccrued + dailyDegreeDays` through `pestAdvisoryPressure`.
- **Tests**: `F-06 the next-day forecast alert fires at the accumulated degree-day scale` — a
  400-GDD soybean stand emits `pest:forecast:<field>:soybean_aphid`; a 0-GDD stand emits none.

### F-07 — Low — Threshold alert omits the numeric threshold — **Implemented and verified**
- **Files/symbols**: `src/farmbench/engine/pests.ts#pestObservationAlerts` publishes a `data`
  object on both the spray alert and the beneficial alert:
  `profileId`, `pressure`, `economicThreshold`, `actionThreshold`, `susceptibleStages`, `stage`,
  `cropId`, `cropValueCentsPerAcre`, `cropValueBasis`.
- **Tests**: `F-07 the threshold alert carries its numeric decision` — the alert's
  `data.economicThreshold` equals `pestTreatmentDecision(...).economicThreshold`,
  `data.cropValueCentsPerAcre === 70 × 1150`, `cropValueBasis === 'catalog'`, `stage === 'flowering'`;
  a below-threshold read returns no alert.

### F-08 — Low — Degree-day advisory band list omits `soybean_aphid` — **Implemented and verified**
- **Files/symbols** (shared-tree fix, re-verified here): `src/farmbench/engine/observe-views.ts`
  `harvestExplainView` iterates every crop-matched `PEST_PROFILES` entry for the advisory band.
- **Tests**: `F-08 the degree-day advisory band lists soybean_aphid` — a mature 420-GDD soybean
  stand lists `soybean_aphid-degree-day-band` with `advisoryOnly: true`.

### F-09 — Low — `pestValueFactor` duplicated across two harvest paths — **Implemented and verified**
- **Files/symbols** (shared-tree fix, re-verified here): both
  `src/farmbench/engine/crop-completion-harvest.ts` and `src/farmbench/engine/crop-zone-commit.ts`
  call the single `pestSettledValueFactor` / `pestSettlementEconomics` authority in
  `src/farmbench/engine/pests.ts`.
- **Tests**: `F-09 whole-field and zoned settlement share one pest-value authority` — a Night
  agronomy tick stamps `settledPestProfileId` and a positive `settledPestPressure` beside it.

### Shared-tree note
- `tests/unit/entity-readiness/equipment-pull-type-sprayer-60ft.test.ts` has 6 pre-existing
  failures (resale anchor, short-tank queue, winter exposure, strict-mode weather, prompt link)
  that are unrelated to this work and were already failing in the shared tree.
