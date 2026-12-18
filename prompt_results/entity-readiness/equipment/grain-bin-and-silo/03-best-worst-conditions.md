# Stage 3 — Best and worst conditions

**Stage verdict: Fully functional.** Dry/cool/prepped versus wet/warm/mixed/damaged grain changes persisted bushels, grade and risk readouts through Night callers. This stage's helpers have live callers and the observation layer discloses the condition before the agent commits grain.

Persona: seed `gb-audit-2026` (analysis lens), standard ruleset, opening state, 365-day horizon. No runtime probe.

## Evidence matrix

| Claim | Source symbol | Evidence class |
|---|---|---|
| Safe moisture gate is live at intake and at drying-clear | `drying.ts#safeStorageMoisture:409-416`; `storage.ts#store_grain:2703-2758`; `drying.ts#clearWetClockIfDry:435-456` | source-verified |
| Aeration equilibrium from persisted weather air, caller overrides ignored | `drying.ts#aerationEquilibriumMoisturePct:1191-1206`; `storage-logistics.ts#storageAirForDay:282-316`; `storage.ts#aerateStorage:1705-1749` | source-verified |
| Mycotoxin index and sample-grade threshold 50 | `drying.ts#mycotoxinRiskIndex:1330-1374`, `#SAMPLE_GRADE_MYCOTOXIN_THRESHOLD:1238`, `#effectiveGradeForLot:1382-1473` | source-verified |
| Mixing share changes bushels above 2-point spread | `storage-logistics.ts#binMixingSpoilageShare:1217-1223`, `#binMixingSpoilageLoss:1226-1243`; `drying.ts:652-660` | source-verified |
| Heating predicate >20% moisture, >20 C, >24 h (oilseed lower) | `storage-logistics.ts#SILO_HEATING_GRAIN_THRESHOLDS:1018-1022`, `#siloHeatingRisk:1039-1062` | source-verified |
| Failed structure adds .25 spoilage step (helper exists) | `infrastructure-assets.ts#FAILED_BIN_SPOILAGE_STEP:1188`, `#failedStorageSpoilageFactor:1203-1231` | source-verified |
| Observation publishes moisture, temperature, prep, wet clock, mycotoxin, enabling tool | `observe-views-slices.ts:127-165, 192-253`; `observability.ts#get_storage_status:237-389` | source-verified |

## Complete trace

- **Exposed.** `manage_storage` (aerate/prep/enter/status) and `store_grain` are provider-visible storage tools (`storage.ts:2344-2406`) — source-verified.
- **Reachable.** A harvested `unit: 'bu'` lot carries `moisturePct`, `wetHoldingHours`, `grade`, `storageQuality` and optional `grainTemperatureC` (`state/storage-state.ts#InventoryLotState:40-206`). Weather-driven air and catalog profiles are available at opening (source-verified).
- **Executed.** Night `createMarketSystem` maps each stored grain lot through `binPrepSpoilageMultiplier`, `binMixingSpreadPct`, `failedStorageSpoilageFactor`, `siloHeatingRisk` and `grainNightShrinkLoss` (`market-system.ts:602-683`), persisting reduced `quantity`/`valueCents`/`grade` (`:737-746`) — source-verified.
- **Effective.** `grainQualityDecayBu` and `binSpoilageLossBu` quantize real integer bushels (`storage-logistics.ts:992-1015, 1245-1262`); heating adds a one-night `SILO_HEATING_LOSS_RATE_PER_DAY = 0.002` loss (`storage-logistics.ts:1130-1140`; `market-system.ts:675-682`). Mycotoxin ≥50 grades the lot `sample` at every sale outlet via `effectiveGradeForLot` (callers at `tools/registry/logistics.ts:1741`, `markets.ts:811`, `market-channels.ts:187`, `engine/markets.ts:865`) — source-verified.
- **Observable and recoverable.** `buildObservation` storage slice publishes per-structure `used/free`, `condition`, `prepFreshDaysRemaining`, `riskSummary.heating/sampleGradeSuspected/wetHolding`, and per-lot `moisturePct`, `grainTemperatureC`, `mycotoxinRiskIndex`, `wetHoldingHours`, `sampleGradeSuspected`, `enablingTool` (`observe-views-slices.ts:127-165, 192-253`). Recovery tools: `manage_storage aerate`, `dry_batch`, `move` and `bait` (source-verified).
- **Settled and durable.** Night loss posts `storage`/`heating` entries via `postMarketRealizedLoss` (`market-system.ts:756-769`), persisted `storageQuality.storageLossPct` accumulates (`:722-736`) and grade aging is idempotent by ordinal (`:241-260`) — source-verified.
- **Repeatable and economical.** Grade aging uses persisted `storedYearIndex`/`storedDay`, so it survives a phase/year boundary (`market-system.ts:245-252`). Economics not probed.

## Note (not an open finding)

The `.25` failed-structure multiplier is wired at Night, but the opening hopper bin's link is broken — see **GB-OPEN-BIN-FAIL-LINK** in [findings-and-fixes.md](findings-and-fixes.md). This stage rates the condition *model* as functional; the identity link is audited in stages 1/2/6.

Back to the [index](README.md).
