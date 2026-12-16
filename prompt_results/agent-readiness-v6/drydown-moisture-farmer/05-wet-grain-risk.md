# Stage 5 - Wet-grain risk

Config: seed 1 (no run), `realism_v1`, `standard`, 365 days.

## Gates

| Gate | Result |
|---|---|
| Exposed | Pass - Night pass in `createMarketSystem`; `get_storage_status` |
| Reachable | Pass - stored lots |
| Executed | Pass (source) - wet-holding clocks and shrink advance at Night |
| Effective | Pass (source) - heating/mycotoxin affect grade and shrink |
| Observable/recoverable | Pass - heating warnings, bait/clean prep |
| Settled/durable | Pass (source) - one shrink writer, zero lots dropped |
| Repeatable/economical | Not established |

## Evidence matrix

| Claim | Source symbol | Class |
|---|---|---|
| Wet-holding clocks advance | `src/farmbench/engine/storage-logistics.ts#advanceWetHoldingClocks` | SV |
| Heating risk predicate | `#siloHeatingRisk` | SV |
| Capacity intake is bounded | `#storageCapacityAvailable`, `#storedQuantityInStructure` | SV |
| Mycotoxin index uses moisture over 14% and warmth over 10 C | `src/farmbench/engine/drying.ts#mycotoxinRiskIndex`, `#MYCOTOXIN_RISK_COEFFICIENT` | SV |
| Sample grade applies at index 50 | `#effectiveGradeForLot`, `#SAMPLE_GRADE_MYCOTOXIN_THRESHOLD` | SV |
| Night shrink is applied by the market system | `src/farmbench/engine/market-system.ts#createMarketSystem`; `src/farmbench/engine/drying.ts#grainNightShrinkLoss` | SV |
| Bin prep/bait scale spoilage | `src/farmbench/engine/storage-logistics.ts#BIN_PREP_MULTIPLIER_PREPPED`, `#BIN_PREP_MULTIPLIER_BAITED` | SV |
| Co-stored lots share air and contagion | `src/farmbench/engine/drying.ts#coStoredContagionUplift`, `#CO_STORAGE_CONTAGION_SHARE` | SV |
| Pests grow and contaminate at Night with a paid bait cure | `src/farmbench/engine/storage-logistics.ts#storagePestNightGrowth`, `#advanceStoragePestsNight`, `#baitStoragePests` | SV |

## Trace

- Tool: none (Night); reads via status.
- Availability: stored lots.
- Handler mutation: lot moisture/quantity/grade/storage loss.
- Night: market system.
- Persisted state: storageQuality record; pest population.
- Observation: heating and pest alerts with enabling tools.
- Ledger/NAV: shrink posted to storage/cash-neutral loss.
- Rejection/recovery: bait refuses uninfested/full structure.

## Notes

A dried lot no longer contributes wet-clock pressure because `dryGrainLot` resets the clock and drops stale equilibrium.
