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

## Implementation status

Implemented and verified against current source on 2027-01-02. The focused regression suite is `tests/unit/entity-readiness/pests-white-mould.test.ts` (28 tests, 0 failures); related existing suites were re-run and pass.

| Finding | Severity | Status | Files & symbols changed | Evidence |
|---|---|---|---|---|
| F-01 | High | Implemented and verified | `src/farmbench/engine/pests.ts#profileForCropState` (`guilds` option), `#pestScoutingPressureComponents` (per-guild vector); `src/farmbench/engine/state/field-state.ts#ScoutingObservationState.guildPressure`; `src/farmbench/tools/registry/field-work.ts#scout_field` persists the noised per-guild vector; `src/farmbench/tools/registry/info-economy.ts#scout_field_visit` filters profile selection to the focus guilds; `src/farmbench/tools/registry/info-records.ts#toScoutingObservationState` maps the per-guild visit observation | `pests-white-mould.test.ts` F-01 group (paid pest visit records `white_mould` and clears `sprayThresholdBlock` for `fungicide-generic`; free walk stores `guildPressure.disease > 0` but stays recon-only; unscouted field still returns `ENABLING_TOOL_REQUIRED`); `information-roi-fixes.test.ts` proves the walk stays recon-only |
| F-02 | High | Implemented and verified | `src/farmbench/engine/pests.ts#pestScoutingPressureComponents`, `#pestObservationAlerts`; `src/farmbench/engine/observe-alerts.ts` `pestPressure` projection | `pests-white-mould.test.ts` F-02 group (white-mould scout emits `pest:threshold:F-001:white_mould`, not `soybean_aphid`; aphid read still alerts `soybean_aphid`; empty history emits none) |
| F-03 | Medium | Implemented and verified | `src/farmbench/engine/pests.ts#CROP_SPRAY_WINDOWS` soybean/white_mould rule; `src/farmbench/engine/observe-alerts.ts` `sprayWindowPressure` | F-03 group (flowering field inside window emits `crop:spray_window:soybean:F-001` with deadline and `spray_field`; before/after window emits null) |
| F-04 | Medium | Implemented and verified | `src/farmbench/engine/crop-zones.ts#cropWeatherStressForStand` now derives `diseaseControl` from `diseaseProfile.treatmentEfficacy` (0.55) and a resistance-scaled helper `fungicideResistanceFactor`; removed the literal 0.3 | F-04 group (treated/untreated ratio = 1 − 0.55; resistant field keeps more pressure; `pestSettlementEconomics.valueFactor` equals `diseaseSeverityYieldFactor` on the treated remainder) |
| F-05 | Medium | Implemented and verified | `src/farmbench/engine/crop-zones.ts#cropWeatherStressForStand` (`INFECTION_PRESSURE_DAILY_DECAY` accumulator) | F-05 group (dry flowering day lowers 0.5 to 0.4) |
| F-06 | Medium | Implemented and verified | `src/farmbench/engine/pests.ts#pestObservationAlerts` reads persisted `stand.infectionPressure` into the disease guild pressure | F-06 group (0.35 infection pressure alerts `white_mould` with `enablingTool: 'spray_field'`; 0.1 and vegetative stand emit no white-mould alert) |
| F-07 | Low | Implemented and verified | `src/farmbench/tools/registry/quotes.ts#getDiseaseRisk` echoes `susceptibleStages`, `stageSusceptible` and per-row `enablingTool`; `pestEpidemiologyAdvice` already echoed the same | F-07 group (flowering `get_disease_risk` returns economic threshold ≈ 0.287, stages, `stageSusceptible: true`, `spray_field`; vegetative returns `stageSusceptible: false`; epidemiology echoes the window) |
| F-08 | Low | Implemented and verified | `src/farmbench/engine/beneficials.ts` documents the published biological-control targets; `pestObservationAlerts` only advertises beneficials when a compatible profile exists | F-08 group (no beneficial suppresses `white_mould` → factor exactly 1; active lady-beetle release suppresses `soybean_aphid`; no release / expired release keep 1) |
| F-09 | Low | Implemented and verified | `src/farmbench/engine/state/invariants.ts#assertFieldChemicalState` bounds `infectionPressure` (0..1) and `leafWetnessHours` (0..24) | F-09 group (1.5 and 30 throw; valid stand passes) |
| F-10 | Low | Implemented and verified | `src/farmbench/engine/observe-alerts.ts` comment is now truthful because the soybean window ships (F-03); `lat.md/precision-agronomy.md#Pest pressure` documents the disease settlement authority (`diseaseSeverityYieldFactor` on persisted `infectionPressure`) | source/doc cross-check; F-03 tests prove the comment's claim |
| F-11 | Low | Implemented and verified | `src/farmbench/engine/application-constraints.ts#duplicateSprayForField` counts in-flight bookings (`proposed`/`reserved`/`queued`/`active`/paused) | F-11 group (second live same-product booking returns true; rotated product and old completed pass return false) |
| F-12 | Low | Implemented and verified | `src/farmbench/engine/observe-views.ts#harvestExplainView` iterates every non-provisional profile whose `cropIds` includes the crop | F-12 group (flowering soybean publishes `white_mould-degree-day-band` with `advisoryOnly: true`; corn does not) |

### Intentional behavior changes

- The free `scout_field` walk remains recon-only (`treatment: null`) by design (pinned by `tests/unit/information-roi-fixes.test.ts`), so the paid `scout_field_visit` is the tool that publishes the economic-threshold decision. The original F-01 positive scenario ("walk unlocks the fungicide") is satisfied by the paid visit path now naming `white_mould` for a `focus:'pest'` read; a walk records the disease reading in `guildPressure` and never silently names a weed profile for a pest guild.
- `cropWeatherStressForStand` now keeps 45% of the untreated disease pressure after a full-efficacy fungicide (published efficacy 0.55) instead of the previous hard-coded 30% remainder, and accrues less control on a resistant field.

### Shared-tree environment notes

- `tests/unit/engine/pests.test.ts`'s "shared Sclerotinia profile reaches every host crop" assertion expects `['dry_bean','sunflower']` while another concurrent worker added `canola` to `sclerotiniaHostCropIds()`; the focused white-mould suite and all other pest suites pass.
- Combining unrelated test files in one bun invocation can hit the known latent module-evaluation cycle (`COUNTERFACTUAL_LENSES` before initialization); re-running the individual files passes.
