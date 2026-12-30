# Findings and fixes

Re-derived from current source on 2026-12-29 for `prompts/plan-prompt/pest-04-white-mould.md`. Evidence class: `source-verified` only. No fixed-seed dispatcher probe was run. Severity ranks: Critical / High / Medium / Low.

Resolved-and-not-re-reported (per post-remediation notes and re-checked in source): `pestSettlementEconomics` reaches the harvest report (`crop-completion-harvest.ts:1474-1484`, `1666`); `pestObservationAlerts` is published in `buildObservation` (`observe-views.ts:7640`); `agronomy.ts#fieldMoaResistance` compounds resistance through `resistanceFactorAfterSpray` (`agronomy.ts:691`, `742`); `pestCropValueCentsPerAcre` supplies both the alert and harvest crop value (`pests.ts:715`, `crop-completion-harvest.ts:1481`); `pestSettledValueFactor` applies the profile loss factor for non-disease profiles; `MIN_SUPPRESSION` is the shared floor; `advancePestPressure` is exported (`pests.ts:87`) and called from `agronomy.ts:966`; `pestDailyGrowth` and `projectResistanceTrajectory` stay advisory-only.

## Findings (ranked)

### F-01 — High — free `scout_field` walk records a weed profile on soybean and blocks the white-mould fungicide
- **Where**: `src/farmbench/tools/registry/field-work.ts#scout_field` (`756-830`, `883-915`); `src/farmbench/tools/registry/field-work-advisory.ts#pestProfileForCrop` (`97-113`); `src/farmbench/tools/registry/field-work-resistance.ts#sprayThresholdBlock` (`128-160`).
- **Why it matters**: `scout_field` computes one seeded `PestPressure` (`pestPressureComponents`, `agronomy.ts:915`), then selects a single profile by highest guild pressure. On soybean `weeds` always exceeds `disease` (seed `scenario-crops-only`, day 120/180/220: weeds 0.140/0.249/0.334 vs disease 0.070/0.125/0.168). The walk therefore persists a `focus:'weed'`, `treatment.profileId:'waterhemp'` record. `sprayThresholdBlock`'s `matchingScout` requires the entry's guild to equal the product's guild, so a `fungicide-*` spray returns `ENABLING_TOOL_REQUIRED / SCOUT_REQUIRED` ("no scouting record exists") on every walk-scouted soybean field. Direct handler invocation on the fixed seed confirmed: walk → `focus:'weed'`, `profileId:'waterhemp'`, `sprayThresholdBlock(..., 'fungicide-generic')` → `ENABLING_TOOL_REQUIRED`; the paid `scout_field_visit` with `focus:'pest'` → `treatment.profileId:'white_mould'` → `null` (passes).
- **Fix**: persist per-guild pressure on the scouting record (`ScoutingObservationState`, add `weeds`/`insects`/`disease` or a `guild`-keyed vector) in `scout_field` at `field-work.ts:906-925`, and make `sprayThresholdBlock`/`scoutingPressureBlock` (`field-work-resistance.ts:86-160`) build components from the matching guild instead of requiring the single recorded profile guild to match. Do not relax the freshness/threshold gates.
- **Positive regression**: a flowering soybean field, a `scout_field` walk with disease observation ≥ 0.287, then `sprayThresholdBlock(state, field, 'fungicide-generic') === null` and a `spray_field` booking succeeds.
- **Negative regression**: a vegetative field or a disease read below the economic threshold still returns `BELOW_ACTION_THRESHOLD`; a field with no scouting record still returns `ENABLING_TOOL_REQUIRED`.

### F-02 — High — threshold alert and `pestPressure` projection misname the pest as `soybean_aphid`
- **Where**: `src/farmbench/engine/pests.ts#pestObservationAlerts` (`787-806`); `src/farmbench/engine/observe-views.ts` `pestPressure` advisory block (`~4598-4665`).
- **Why it matters**: both build the profile from `pestScoutingAccumulatedPressure(history)` (a single scalar) and pass `{weeds: pressure, insects: pressure, disease: pressure}`. `profileForCropState` uses strict `>` to replace the candidate, so the first soybean profile in insertion order (`soybean_aphid` at `pests.ts:354`) wins every tie. Direct call on a state with a `white_mould` scouting record at 0.649 produced `pest:threshold:F-001:soybean_aphid` ("Soybean aphid ... exceeds the economic threshold"). The white-mould warning never appears, and the published economic threshold is the aphid's, not white mould's.
- **Fix**: carry the guild/profile on the scouting record (see F-01) and have `pestObservationAlerts`/`pestPressure` use the recorded profile id and its guild pressure; alternatively use `{weeds: 0, insects: 0, disease: pressure}` when the recorded `treatment.profileId` is `white_mould` and a per-guild vector is unavailable.
- **Positive regression**: a pest-focus soybean scout whose treatment profile is `white_mould` emits `pest:threshold:<field>:white_mould` and `pestPressure.profileId === 'white_mould'`.
- **Negative regression**: an aphid-focused read still alerts `soybean_aphid`; an empty history emits no pest alert.

### F-03 — Medium — `CROP_SPRAY_WINDOWS` has no `soybean` entry, so the white-mould window is never published
- **Where**: `src/farmbench/engine/pests.ts#CROP_SPRAY_WINDOWS` (`1365-1410`); `src/farmbench/engine/observe-alerts.ts` `sprayWindowPressure` branch (`1680-1700`).
- **Why it matters**: the window table covers `dry_bean`, `sunflower`, `barley`, `potato` only; `cropSprayWindowAlert` returns `null` for soybean, and `protectantWindow` is absent. The comment above the alert fan-in claims a missed "white-mould window" would be visible, but no code path can produce it. The agent lip service from the prompt about a flowering-derived deadline is not satisfied for this entity.
- **Fix**: add a `soybean` rule to `CROP_SPRAY_WINDOWS` (`{cropId:'soybean', profileId:'white_mould', enablingTool:'spray_field', startsBeforeFloweringDays:7, endsAfterFloweringDays:10, actionPressure: PEST_PROFILES.white_mould.actionThreshold}`) and add a soybean branch to `sprayWindowPressure` (`observe-alerts.ts:1680`).
- **Positive regression**: a flowering soybean field at infection pressure ≥ 0.2 emits `crop:spray_window:soybean:<field>` with a deadline and `enablingTool:'spray_field'`, and `protectantWindow.status === 'open'`.
- **Negative regression**: the same field before `flowering` or after the deadline emits no window alert (status `upcoming`/`closed`).

### F-04 — Medium — treated white-mould loss uses a hard-coded 0.3 multiplier instead of the published 0.55 efficacy
- **Where**: `src/farmbench/engine/crop-zones.ts#cropWeatherStress` (`2093-2110`); `src/farmbench/engine/pests.ts#pestTreatmentDecision` (`1097-1144`) and `#pestLossBand` (`1256-1306`).
- **Why it matters**: `cropWeatherStress` applies `infectionPressure * (recentFungicide ? 0.3 : 1)` — an effective 70% reduction — while `pestTreatmentDecision`, `pestLossBand` and the harvest `pestEconomics` use `profile.treatmentEfficacy = 0.55`. Static arithmetic at pressure 0.5 on soybean (80,500¢/acre) gives: live treated loss 2,657¢/acre vs published 3,985¢/acre; live net 3,399¢/acre vs published 2,070¢; at the 0.287 threshold the live treatment already pays (+758¢) while the published math is break-even. The threshold, the ledger and the settled lot disagree, and `provenance`-claimed single-authority economics on `pestLossBand` is not true for disease settlement.
- **Fix**: in `cropWeatherStress`, pass the disease profile and compute the treated remainder from `profile.treatmentEfficacy` (or compute the whole treated/untreated pair through `pestLossBand` / `pestSettlementEconomics`) instead of the literal `0.3`; scale by resistance (see stage 7).
- **Positive regression**: a flowering soybean stand at `infectionPressure=0.6` after a completed fungicide settles at `0.6 * (1 − 0.55) = 0.27`, and `diseaseSeverityYieldFactor(0.27, 0.22)` matches `pestSettlementEconomics.valueFactor`.
- **Negative regression**: an untreated stand is unchanged; a non-disease profile path is unchanged; a high-resistance field applies a smaller treated reduction than a clean field.

### F-05 — Medium — persisted `infectionPressure` is sticky and never decays
- **Where**: `src/farmbench/engine/agronomy.ts` telemetry block (`2012-2015`); `src/farmbench/engine/crop-zones.ts#withStandTelemetry` (`1949-1960`).
- **Why it matters**: telemetry only adds `infectionPressure` when the computed value is `> 0`; `withStandTelemetry` copies only defined keys, so a later dry day leaves the last wet-day value on the stand forever. A single wet flowering day can settle a full harvest loss (or an artificial post-spray survivor) even after a dry finish.
- **Fix**: write `infectionPressure` every tick (including 0) or decay it by a bounded per-day factor; keep the write inside the stage-gated window so out-of-stage stays 0.
- **Positive regression**: after two dry flowering days `stand.infectionPressure === 0` (or is strictly lower than the wet-day value).
- **Negative regression**: a wet flowering day still raises pressure; a treated stand still reflects its reduced pressure.

### F-06 — Medium — no economic-threshold alert is driven from persisted `infectionPressure`
- **Where**: `src/farmbench/engine/pests.ts#pestObservationAlerts` (`749-828`); `src/farmbench/engine/observe-alerts.ts` `crop:infection` (`1659-1667`).
- **Why it matters**: the only persisted-pressure alert fires at `≥ 0.5` and points at `get_spray_stop_status` (a work-window tool), not at the spray. At the white-mould economic threshold (~0.287) nothing is emitted from persisted pressure unless the agent has already scouted. An outbreak just above threshold can be hidden, which is the agent friction stage 9 names.
- **Fix**: evaluate `pestTreatmentDecision` for `white_mould` against `stand.infectionPressure` in `observe-alerts.ts` (or extend `pestObservationAlerts` to include persisted pressure with an explicit `pressureSource`), emitting `enablingTool: 'spray_field'` and the stage window.
- **Positive regression**: a flowering soybean stand with `infectionPressure=0.35` and no scouting history emits a `white_mould` threshold alert with `enablingTool: 'spray_field'`.
- **Negative regression**: a vegetative stand or `infectionPressure=0.1` emits no threshold alert.

### F-07 — Low — `get_disease_risk` and epidemiology omit the economic threshold, stage window and direct spray tool
- **Where**: `src/farmbench/tools/registry/quotes.ts#getDiseaseRisk` (`911-946`); `src/farmbench/tools/registry/field-work-advisory.ts#pestEpidemiologyAdvice` (`275-296`).
- **Why it matters**: `get_disease_risk` publishes a coarse `treatmentBand` (0.5/0.25) that does not match the computed economic threshold (~0.287), names only `scout_field` and gives no `susceptibleStages`; the epidemiology block omits `stageSusceptible`. The agent cannot see the stage window or the enabling spray tool from the readout.
- **Fix**: derive `treatmentBand`/verdict from `pestTreatmentDecision`, echo `economicThreshold`, `susceptibleStages`, `stageSusceptible` and `enablingTool: 'spray_field'` in both payloads.
- **Positive regression**: a flowering soybean `get_disease_risk` response carries `economicThreshold ≈ 0.287`, `susceptibleStages`, `stageSusceptible:true`, and `spray_field`.
- **Negative regression**: a vegetative ground read returns `stageSusceptible:false` and `treat:false`.

### F-08 — Low — no beneficial profile targets a disease; the "beneficial release" alternative does not exist for white mould
- **Where**: `src/farmbench/engine/beneficials.ts#BENEFICIAL_PROFILES` (`21-57`); `#beneficialTargetsCrop` (`449-456`); `#beneficialSuppression` (`489-516`).
- **Why it matters**: every beneficial profile targets an insect id, so `beneficialSuppression(field,'white_mould',clock)` always returns 1 even though soybean crops are accepted for releases (because soybean also carries `soybean_aphid`). Stage 9's "next enabling tool (a spray work order or a beneficial release)" has no beneficial path for this disease.
- **Fix**: document insect-only scope in `beneficials.ts` and `pests.ts` alerts (do not imply a beneficial alternative), or add a disease-targeting release profile if the design intends one, with provisional provenance.
- **Positive regression**: for an insect profile (e.g. `soybean_aphid`) an active release lowers `beneficialSuppression` below 1; for `white_mould` it stays 1 unless a disease-targeting profile exists.
- **Negative regression**: no release → factor exactly 1; an expired release is ignored.

### F-09 — Low — invariants do not bound `infectionPressure`/`leafWetnessHours`
- **Where**: `src/farmbench/engine/state/invariants.ts#assertFieldChemicalState` (`749-786`).
- **Why it matters**: a corrupted or hand-built state can persist `infectionPressure` outside 0..1 or `leafWetnessHours` outside 0..24 without failing the tick invariant, unlike `weedSeedbank`/`herbicideCarryover` which are bounded.
- **Fix**: add `cropStand.infectionPressure` (finite, 0..1) and `cropStand.leafWetnessHours` (finite, 0..24) assertions to `assertFieldChemicalState`.
- **Positive regression**: `assertStateInvariants` throws on `infectionPressure = 1.5`.
- **Negative regression**: a normal seeded stand passes the sweep.

### F-10 — Low — documentation/comment drift on the white-mould window and the disease settlement authority
- **Where**: `src/farmbench/engine/observe-alerts.ts` comment near `1680` ("missed head/blight/white-mould window is visible"); `lat.md/precision-agronomy.md#Pest pressure`.
- **Why it matters**: the comment claims a white-mould window alert that cannot fire (F-03); the `lat.md` Pest pressure section does not state that the live corn/soybean disease loss is `diseaseSeverityYieldFactor` on persisted `infectionPressure` (the `pestSettlementEconomics` value factor is bypassed for disease).
- **Fix**: update the comment (or ship F-03) and document the corn/soybean disease settlement authority in `lat.md/precision-agronomy.md`.
- **Positive regression**: documentation check asserts the maintained symbol description matches code.
- **Negative regression**: a doc claim that a soybean `protectantWindow` is published must fail until F-03 lands.

### F-11 — Low — duplicate-spray protection ignores in-flight bookings
- **Where**: `src/farmbench/engine/application-constraints.ts#duplicateSprayForField` (`1181-1216`).
- **Why it matters**: only `status === 'complete'` passes are counted, so two `spray_field` bookings for the same product can coexist before the first completes and both will settle a 2,800¢/acre charge.
- **Fix**: also count an active/proposed `spray_field` order for the same field and product within the 7-day window and refuse `DUPLICATE_SPRAY`.
- **Positive regression**: a second `spray_field` booking while the first is `active` is refused with `DUPLICATE_SPRAY`.
- **Negative regression**: a rotated product or a completed pass 8 days ago is allowed.

### F-12 — Low — white-mould degree-day advisory band is never published in `fieldYieldLimiters`
- **Where**: `src/farmbench/engine/observe-views.ts` `fieldYieldLimiters` loop (`4605-4628`).
- **Why it matters**: the loop iterates only `['corn_rootworm', 'fusarium_head_blight']`, so `white_mould-degree-day-band` is not surfaced even as advisory information on soybean.
- **Fix**: iterate every non-provisional profile whose `cropIds` includes the crop (or add `white_mould`/`gray_leaf_spot` to the list).
- **Positive regression**: a flowering soybean stand with GDD ≥ 380 publishes a `white_mould-degree-day-band` advisory row marked `advisoryOnly:true`.
- **Negative regression**: a corn field does not publish a white-mould row.

## No-open-finding notes

- `pestDailyGrowth` has zero production callers and is documented advisory-only — expected, not a defect.
- `projectResistanceTrajectory` is advisory-only and surfaced by `get_spray_stop_status` — correct.
- `advancePestPressure` is exported and called from `agronomy.ts:966` — the stale prior finding (unexported) is resolved.
- `sclerotiniaDiseasePressure`/`sclerotiniaHarvestSettlement` are a separate live path for `dry_bean`/`sunflower` and do not apply to soybean.
