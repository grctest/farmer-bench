# Stage 4 — Holding (aeration, wet clocks, heating)

Tools: `manage_storage action=aerate` (storage.ts:1787-1789 → aerateStorage :1166-1214) → engine/drying.ts#aerateGrainLot:1712; `get_storage_status` reads.

| Element | Evidence (source-verified) |
|---|---|
| Schema/registration | airflowHours default 24, exchangeRatePerHour default 0.1 (caller state-derived? both caller-supplied bounded: hours>0, exchange 0-1, airTemp −40..60 :1731-1746) |
| Caller-economics fix (historical H-42-1 resolved) | aerateStorage passes fanCostCentsPerHour = AERATION_FAN_COST_CENTS_PER_HOUR constant (:1180), **not** caller input; caller airTemperatureC/grainTemperatureC/relativeHumidityPct echoed ignoredArgs (:1198-1210) and storageAirForDay ignores overrides (storage-logistics.ts:276-310). INSUFFICIENT_FUNDS if cash < round(cappedHours×rate) (:1766-1768) |
| Executed/mutation | airflowHours capped AERATION_MAX_AIRFLOW_HOURS_PER_CALL (:1747-1750); equilibrium via aerationEquilibriumMoisturePct (:809); moisture moves toward equilibrium by hours×exchange; quantity dry-matter conserved: qty×(100−old)/(100−new) when drying (:1785-1790); grade via grainGradeAfterDrying; value×retentionRatio; ledger utilities/cash fan cost (:1769-1777); clearWetClockIfDry clears clock when ≤ safe |
| Repeated calls | No per-day cap in aerateGrainLot itself — each call charges fan cost and re-equilibrates same day (dispatcher idempotency only dedupes identical callId+args in same round). Diminishing moisture effect is the natural brake; cost is linear per call |
| Wet clocks | advanceWetHoldingClocks (storage-logistics.ts:788-838) adds elapsedHours (phase window, market-system.ts:405-407) every tick incl. non-Night; limitsReached → WET_HOLDING_LIMIT notice once per crossing (:411-426) |
| Heating | siloHeatingRisk (storage-logistics.ts:1004-1027): grain >20% moisture, >20C, >24h; oilseed >15/>15/>12. Night uses provisional 25C (market-system.ts:450,545-550) since lots carry no probe. Historical M-42-2 resolved: heatingLossBu priced separately and deducted (:563-590) with SILO_HEATING notice realizedLossCents |
| Night shrink (single writer grain) | grainNightShrinkLoss (drying.ts:388+) with prepMultiplier×failedFactor, spread, stagedOutdoor; quantity/value written once in market-system Night (:553-599), storageLossCents accumulated → ledger posting below (:600+) |
| file:symbol | drying.ts#aerateGrainLot/#aerationEquilibriumMoisturePct/#grainNightShrinkLoss; storage-logistics.ts#advanceWetHoldingClocks/#siloHeatingRisk; market-system.ts createMarketSystem |
| Evidence | source-verified |
| **Gate verdict** | **Pass (source)** for Exposed/Reachable/Executed/Effective/Settled; repeated-call economics disclosed via fan cost each call (no hidden free aeration) |
