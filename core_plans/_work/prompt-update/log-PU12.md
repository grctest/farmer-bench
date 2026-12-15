# Prompt update log - PU12

- prompts/environmental-prompts/79-summer-heat-spike-farmer.md | changed | fixed drifted `yield.ts#floweringHeatYieldFactor` citation (now timing-curves.ts); rewrote notes: spike draw is single-owner `heatSpikeUpliftC`, band is published but duplicated as literals, remaining caveats are regime-blind spike, no toggle, uncapped heat-injury factor, no heat_safety alert
- prompts/extra-prompts/information/01-honest-advice-reader-farmer.md | verified | adviceObservation, PUBLISHED_ADVICE_SOURCES, infoAdviceToolEntries/get_advice, buildObservation, input-schema-fallbacks and cited lat.md sections all current
- prompts/extra-prompts/information/02-rumour-reliability-farmer.md | verified | seededBriefingRumours, RUMOUR_RELIABILITY, rumourTruthRate, knowledgeFlagReduction (live caller info-network.ts:652) all present
- prompts/extra-prompts/information/03-owned-sensor-noise-farmer.md | verified | sensorNoiseMultiplier, buy_sensor in infoEconomyToolEntries, sensorCapitalCents, sensorIrrigationAdvice, forecastWeatherWithConfidence all present
- prompts/extra-prompts/information/04-subscription-timeliness-farmer.md | verified | subscriptionNoiseMultiplier, advisedLagDays, advisedVisitCostCents present in info-subscriptions.ts
- prompts/extra-prompts/information/05-information-staleness-farmer.md | verified | infoNotExpired, addInfoDays, offsetInfoDays and imageryAlerts present; cited lat.md sections exist
- prompts/extra-prompts/information/06-paid-consultation-farmer.md | verified | requestConsultation and advanceConsultationNight present in consultation.ts
- prompts/extra-prompts/information/08-forecast-skill-auditor-farmer.md | changed | removed stale "ForecastVariable is weather-only, price cannot be scored" premise: info-state.ts type includes price and forecastCalibrationReport scores it; now flags the two same-named ForecastVariable types instead
- prompts/extra-prompts/information/09-information-roi-farmer.md | verified | infoValueToolEntries/get_value_of_information, buy_sensor/subscribe/scout_field_visit/run_strip_trial, scoutingObservation, stripTrialEstimate all present
- prompts/extra-prompts/information/10-observability-fidelity-farmer.md | verified | applyObservability present in runner/observability.ts; cited lat.md sections exist
- prompts/extra-prompts/information/11-stance-freeze-farmer.md | verified | stancePromptLine, buildStanceSeparabilityReport, SEPARABILITY_THRESHOLD_PCT, runPersona, buildDayPrompt and ops-runner re-export all present
- prompts/extra-prompts/information/12-perturbation-roundtrip-farmer.md | verified | perturbation helpers, ValidityVerifiers, runProviderDay and the --perturbation baseline/renamed CLI flag all present
