# Findings and fixes — 40 IPM scout

Severity per prompt §6. IDs: prior IDs historical only; H-40-1/M-40-3 reused where the same defect lineage was re-verified.

## H-40-1 (High) — Degree-day/leaf-wetness advice does not drive settlement; corn/soybean disease infection unreachable from clean stand
- **Evidence (source-verified):** pestEpidemiologyAdvice pressure = stand.infectionPressure ?? pestAdvisoryPressure (field-work-advisory.ts:164-172), returned advisoryOnly:true (:267). Settlement uses pestPressureComponents seeded growth (agronomy.ts:832-934) whose degree-day share applies only with advisory option (:921-927); Night call passes no weather/degreeDays (:1542). Disease: cropWeatherStress (crop-zones.ts:1613-1642) selects candidate by disease=stand.infectionPressure??0 then requires kind=disease; corn_rootworm/soybean_aphid precede disease profiles (pests.ts:349-391), so candidate=insect → infectionPressure=0 → telemetry omitted (agronomy.ts:1926). Historical "pestDegreeDayPressure has no caller" is stale (callers: pests.ts:936, field-work-advisory.ts:232, observe-alerts.ts:1926) — the defect is advisory≠settlement, not absence.
- **Exact fix:** In `crop-zones.ts#cropWeatherStress`, select the disease profile independently: iterate profiles for crop+susceptible stage with kind=disease (reuse profileForCropState with disease component computed from pestDegreeDayPressure first), instead of requiring the single candidate to be disease. In `agronomy.ts#pestPressureComponents` live Night path, pass profile weather/degreeDays (stand.gddAccrued) so share scales settlement as advisory does — or explicitly label scout epidemiology `settlementPressure:false` with the seeded value. Pick one authority: recommend wiring `pestDegreeDayPressure` into `pestPressureComponents` when profile+degreeDays present (remove advisory-only gate at :922).
- **Positive regression:** corn stand, wet week, gddAccrued≥480, no fungicide → after Night tick stand.infectionPressure>0 and scout pressureSource='persisted_infection'.
- **Negative regression:** same stand with recent fungicide (sprayControlRecently disease) → infectionPressure scaled 0.3× not 0; dry week (leafWetness<half threshold) → infection stays 0.

## H-40-2 (High) — Paid and free scouting publish incompatible treatment verdicts; spray gate consumes either
- **Evidence (source-verified):** Free scout_field treatment from pestTreatmentDecision/economic threshold (field-work.ts:837-845). Paid visit treatment from toScoutingObservationState: treat = pressure≥0.5 fixed, pest pressure=max(insects,disease) excluding weeds, profileId=`scouting:<focus>` (info-records.ts:54-91). sprayThresholdBlock (field-work-resistance.ts:154-176) blocks when latest.treatment.treat=false regardless of source/focus; pressure fallback uses profile.actionThreshold (0.15-0.22). A paid weed-focus visit at weedPressure 0.4 writes treat=false that then blocks an insecticide spray; a paid pest visit at 0.4 blocks a spray the profile economics (threshold often <0.4) would approve.
- **Exact fix:** `info-records.ts#toScoutingObservationState` — compute treatment via pests.ts#pestTreatmentDecision with the crop's profile (profileForCropState includeProvisional as advisory path) and catalog crop value, and set profileId to the real profile; or omit `treatment` for non-pest foci and teach `sprayThresholdBlock` to ignore treatment when latest.focus (add focus to ScoutingObservationState) mismatches the spray's guild. Prefer both: real economics + focus field.
- **Positive:** paid pest visit pressure 0.35 on soybean aphid (action 0.18) → treatment.treat mirrors free scout_field same-day.
- **Negative:** paid weed-focus visit → sprayThresholdBlock does not block insecticide booking on treatment grounds (still blocks on no-fresh-pest-scout if applicable by design decision — assert chosen semantics).

## M-40-1 (Medium) — Free scout_field is uncharged, duplicates IDs same-day, zoneId is echo-only
- **Evidence:** scout_field handler charges no cash/hours (contrast paid path info-economy.ts:615-630,658), id `SCOUT-<field>-<year>-<day>` (:822) pushed without dedup, zoneId validated then components remain whole-field (:660-668,687-693; observed values not zone-scoped). get_scouting_history reads info store, so free scouts are invisible there (info-economy.ts:700-712).
- **Exact fix:** Either charge scout_field via scoutingCostCents/scoutingOwnerHours like the visit (rename description accordingly) or document as free walk-over and unify stores: make get_scouting_history merge field.scoutingHistory. Append counter to observationId (count of same-day entries). Zone-scope components by zone pestLevel/diseaseLevel when zoneId given, else drop zoneId from schema.
- **Positive:** two free scouts same field/day → distinct ids, history length 2, both in get_scouting_history.
- **Negative:** zoneId unknown → ZONE_NOT_FOUND unchanged; insufficient cash (if charged) → INSUFFICIENT_FUNDS with no history write.

## M-40-4 (Medium) — Prior-year resistance seeding uses first-spray flags for all seasons; projection streak never resets
- **Evidence:** fieldMoaResistance prior-year loop (agronomy.ts:610-623) seasons=sprays.length with flags from sprays[0]; projectResistanceTrajectory streak increments monotonically (pests.ts:1213-1222) unlike live reset (agronomy.ts:659).
- **Exact fix:** Seed by iterating prior sprays in order applying resistanceFactorAfterSpray per spray with its own flags (reuse sprayResistanceFlags per order). In projectResistanceTrajectory add `resetStreakPerSeason?: boolean` defaulting to live semantics (streak=1 at each season's first use when usesPerSeason≥1 and mode unchanged is caller modelling — document), or seed via the ordered loop and keep projection purely advisory with a label.
- **Positive:** prior year: full-rate spray then underdosed spray → seeded factor includes exactly one +0.15.
- **Negative:** alternating modes prior year → streak resets, no trip increment.

## M-40-5 (Medium) — Any spray kills all same-year beneficial releases, including selective fungicide/herbicide passes
- **Evidence:** survivingBeneficials filter (crop-operations.ts:1040-1044) ignores productId/mode; comment claims broad-spectrum only (:1038-1039).
- **Exact fix:** Gate removal on product mode: only insecticide/broad-spectrum products (productMode / label bloomRestricted+insecticide-generic family) clear releases; keep `beneficialTargetsCrop` selectivity.
- **Positive:** fungicide-generic completion → lady_beetle release survives to untilDay.
- **Negative:** insecticide-generic completion → release removed same day, suppression back to 1.

## Resolved (historical M-40-3, source-verified fixed)
`scoutingApplicable` (field-work-resistance.ts:114-119) handles crops without a pest profile; consultation/resistance gates still apply. Do not re-report.

## L-40-1 (Low) — Forecast silently absent at horizon end; scout advice string overstates advisory verdict
- **Evidence:** forecast only when seed,state and day+horizon≤365 (field-work-advisory.ts:191-196); advice string says "treatment is expected to pay" (:925-926) while block is advisoryOnly.
- **Exact fix:** Always emit forecast:{available:false,reason:'horizon'}; reword advice to "advisory: …".
- **Positive/Negative:** day 364 scout → forecast.available=false explicit; day 100 → forecast present.
