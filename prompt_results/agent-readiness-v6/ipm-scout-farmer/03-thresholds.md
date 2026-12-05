# Stage 3 — Thresholds

| Element | Evidence (source-verified) |
|---|---|
| Tool/schema | No standalone threshold tool; verdict embedded in scout_field `epidemiology` block (advisoryOnly:true, field-work-advisory.ts:267) and in field.scoutingHistory treatment |
| Registration/handler | pestEpidemiologyAdvice (field-work-advisory.ts:116-279): leafWetnessHours from weather, degreeDays for profile base/upper, observedPressure=max(0,1-quality), pressure = stand.infectionPressure ?? pestAdvisoryPressure(...) (:159-172); pestTreatmentDecision (pests.ts:963-1019) computes economicThresholdPrice from catalog crop value via pestCropValueCentsPerAcre (:600-610), stageSusceptible gate |
| Engine mutation | **Advisory does not write stand.infectionPressure.** Settlement pressure is seeded pestPressureComponents (agronomy.ts:832-934): hash/day-based growth, efficacy 0 always; profile/stage filtering at :907-933 but degree-day share only applied when options.advisory=true with degreeDays (:921-927) — live Night call (:1542) passes neither |
| Night caller (disease) | cropWeatherStress (crop-zones.ts:1629-1642) computes diseaseInfectionPressure *only if* candidateProfile.kind==='disease'; candidate chosen by profileForCropState with disease=stand.infectionPressure??0, weeds/insects=0 (:1613-1622). For corn/soybean the first insertion-order profile is insect (corn_rootworm/soybean_aphid, pests.ts:349-376), so diseaseProfile=undefined → infection 0 forever (circular). Potato/wheat (disease first) work. Persisted via telemetry only if >0 (agronomy.ts:1926-1928) |
| Pest degree-day callers today | pestAdvisoryPressure→pestDegreeDayPressure (pests.ts:925-944), forecast in field-work-advisory.ts:232, observe-alerts.ts:1926 — historical H-40-1 "no caller" is stale, but callers are advisory/alert only, not settlement |
| Persisted/invariants | stand.infectionPressure optional (phenology.ts:212); invariants check resistance elsewhere |
| Observation | pestObservationAlerts (:634-698) uses pestScoutingAccumulatedPressure (peak within PEST_SCOUTING_WINDOW_DAYS, :249-275) + pestTreatmentDecision with fallback crop value 100,000c/ac (:593,682-688) when catalog absent — different crop-value basis than scout path |
| Ledger/NAV | n/a advisory; settlement via fieldPestQuality (agronomy.ts:937+) in Night tick |
| file:symbol | pests.ts#pestDegreeDayPressure:905, #diseaseInfectionPressure:869, #pestTreatmentDecision:963, #profileForCropState:514; crop-zones.ts cropWeatherStress |
| Evidence | source-verified |
| **Gate verdict** | **Fail (Effective)** — H-40-1 transformed: treat/wait advice and settled loss can disagree; corn/soybean disease infection is unreachable from a clean stand. Arithmetic: profileForCropState picks first profile at pressure 0 (chosenPressure=-1, :555-558), so candidate=disease only if disease profile precedes insect/weed for that crop+stage |
