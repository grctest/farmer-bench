# Stage 4 — Weather and thermal (good and bad)

**Stage verdict: Partially functional (technical).** Persisted temperature feeds heat-intake, thermal health/mortality and the bulk tank; alerts name enabling tools. A cooling/shade intervention mutates persisted state and reduces thermal health/mortality but does not restore dairy intake. Evidence class: `source-verified`.

## Evidence matrix

| Claim | Evidence | Source symbol / line | Class |
|---|---|---|---|
| Seeded daily tMax/tMin, humidity, wind | `dailyWeather`, `relativeHumidityForDay`, `weatherForRunDay` | `src/farmbench/engine/weather.ts` (see `lat.md/weather.md:7-17`) | source-verified (doc + symbol) |
| `heatIntakeFactor` consumes temperature (32→38 °C, 1→0.7) | ration helper | `src/farmbench/engine/livestock-ration.ts:727-731` | source-verified |
| Thermal bands produce mortality/health penalty from weather | `thermalBandsForDay` | `livestock-ration.ts:791-...`; `src/farmbench/engine/livestock-tick.ts:203,1080-1085` | source-verified |
| Shelter relief mutates thermal load from persisted `shelterKind` | `mitigateThermalLoad` | `livestock-ration.ts:747-769`; `livestock-tick.ts:203` | source-verified |
| Dairy heat intake ignores shelter (sheep-only shear relief) | `herdDiscipline` | `src/farmbench/engine/livestock-husbandry.ts:410-427` (DC-07) | source-verified |
| Ambient heat warms the tank every tick; cooler removes it | `nextTankTempC`, `dairyTankTick` | `src/farmbench/engine/dairy-operations.ts:106-147,274-292`; `livestock-tick.ts:995-1003` | source-verified |
| Heat/cold warning with next enabling tool in observation | `observe-alerts`, `buildObservation` | `src/farmbench/engine/observe-alerts.ts:1057-1070`; `src/farmbench/engine/observe.ts` | source-verified |
| `manage_livestock action:shelter/microclimate` persists intervention | husbandry handler | `registry-livestock.ts` description; `livestock-tick.ts:203` | source-verified |

## Full end-to-end trace

| Hop | Detail | Source |
|---|---|---|
| Public tool / action + exact schema | `manage_livestock action:shelter {shelterKind: open\|windbreak\|shelter\|barn}` and `action:microclimate {brooderTempC,creepZoneWarmed,predatorProofed}`; `manage_dairy action:cool_tank\|service_cooler`; `manage_water action:heat` for frozen waterers. Aliases in `registry-types.ts` cover `shelter_kind`, `predator_proofed`, etc. | `livestock.ts:16-18`; `registry-types.ts:206-269` |
| Registration / availability predicate | All livestock tools gated on `state.livestock.length>0`; `manage_dairy` additionally filters dairy herds. | `livestock.ts:18,45`; `animal-care.ts:1233-1250` |
| Handler | Shelter/microclimate tools write herd seams; `manage_dairy` sized cooler to live ambient via `servicedCoolerCapacityCPerTick`; no work order is opened. | `animal-care.ts:1295-1336`; `registry-livestock.ts` handlers |
| Engine mutation | `herd.shelterKind`, `herd.creepZoneWarmed`, `herd.cooler`, `herd.tankTempC`, `herd.conditionScore`, `herd.healthPct`, `tickConditionOffset`. | `livestock-tick.ts:1132-1155`; `dairy-operations.ts:148-157` |
| Scheduler / Night caller | `createLivestockSystem` → `advanceHerdForTick` every tick; weather pulled via `weatherForRunDay`; thermal/mastitis/tank effects gated on `night` where specified. | `livestock.ts:332,510`; `livestock-tick.ts:995-1003,1080-1085` |
| Persisted state + invariants | Tank temperature, shelter, water quality bounds (frozenFraction 0..1), health 0..100 validated each tick/read. | `invariants-livestock.ts:52-77,274-277`; `invariants.ts` |
| Observation / alert | `buildObservation` carries `thermal` band per herd, heat/cold notices, `WARM_TANK`/`COOLER_FAILURE` and enabling tools. | `foundation.ts:388-...`; `observe-alerts.ts:1057-1070` |
| Ledger / NAV settlement | Cool-down/service costs posted; heat-reduced product units reduce saleable milk; condition/health delta moves NAV. | `animal-care.ts:1264-1336`; `scoring.ts:387-394` |
| Exact source symbols | `heatIntakeFactor`, `thermalBandsForDay`, `mitigateThermalLoad`, `nextTankTempC`, `dairyTankTick`, `servicedCoolerCapacityCPerTick`, `buildObservation`, `noticeEnablingTool` | as cited above |
| Evidence class | `source-verified`; no runtime draws observed | — |

## Gate notes

- **Exposed/Reachable/Executed PASS**: tools exist and mutate persisted state.
- **Effective PARTIAL**: yield/health/tank respond; dairy intake not restored by shelter (DC-07).
- **Observable/recoverable PASS**: warnings + cool-down/cooler-service recovery.
- **Settled/durable PASS**: state persists across ticks/year boundaries.
- **Repeatable/economical PARTIAL**: repeated heat cycles work; no dairy-specific heat-cost economics measured.

Runtime behaviour was **not re-probed**.
