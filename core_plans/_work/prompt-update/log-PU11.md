# Prompt update log - PU11

- prompts/environmental-prompts/63-postharvest-don-mycotoxin-sample-grade-farmer.md | changed | sell_spot now uses lotBinTemperatureC + mycotoxinRiskContextForLot; caveat narrowed to the still profile-free 20 C sales readout and dockage preview
- prompts/environmental-prompts/64-drought-well-capacity-irrigation-supply-farmer.md | changed | WELL_CAPACITY_EXCEEDED now ships enablingTool `irrigate_field` plus remedies, so that half of the caveat was dropped; drought still never raises pumping energy
- prompts/environmental-prompts/65-potato-late-blight-wet-canopy-farmer.md | changed | `pestForecastAlerts` moved from `engine/pests.ts` to `engine/observe-alerts.ts`; blight pressure/quality seam re-verified as still open
- prompts/environmental-prompts/66-silo-heating-warm-wet-grain-farmer.md | changed | storage readout now passes the oilseed flag to `siloHeatingRisk`; caveat keeps the provisional 25 C fallback in the Night predicate
- prompts/environmental-prompts/67-controlled-drainage-retention-farmer.md | changed | retention fraction is now published by `drainageRetentionReadout`; caveat keeps the fixed 0.25 blocked-outlet derate
- prompts/environmental-prompts/71-transplant-chill-establishment-farmer.md | changed | nursery card now publishes the establishment preview and window forecast; caveat keeps the regime-blind night-minimum step
- prompts/environmental-prompts/72-open-air-staged-grain-exposure-farmer.md | changed | cover/vermin multipliers are consumed unconditionally at the Night call site, not dead; kept the missing cover state/covering tool
- prompts/environmental-prompts/73-hive-water-stress-forage-dearth-farmer.md | changed | water haul is costed and idempotent, `waterStressed` is published, dearth also fires on drought severity; caveat now flat water draw and overfill charging
- prompts/environmental-prompts/74-produce-holding-grade-decay-farmer.md | changed | consolidated storage slice now has a produce lot row; caveat keeps the missing projected produce grade and paired lens
- prompts/environmental-prompts/75-layer-photoperiod-egg-output-farmer.md | verified | all symbols exist; free lighting, clock-less status multiplier and the flat light tool re-confirmed
- prompts/environmental-prompts/76-graze-rest-parasite-load-farmer.md | changed | nightly rest decay and the priced herd-tick consequence (intake, health, realized loss, mortality) are live; caveat re-anchored to planned-days gain, FEC/drench disconnect and missing paired lens
- prompts/environmental-prompts/78-yard-runoff-ditch-contamination-farmer.md | verified | all symbols exist; the only Night caller still omits containment input so routing cannot produce a complaint
