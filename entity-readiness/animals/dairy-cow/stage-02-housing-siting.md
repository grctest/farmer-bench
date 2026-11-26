# Stage 2 — Housing and siting: freestall, parlor, bulk tank (best and worst)

**Stage verdict: Partially functional (technical).** Housing caps, facility objects, persisted tank temperature, graded dump and welfare reads are live. Facility selection through the public schema, the dairy-specific cooling-intake recovery, and stall-cleanliness scoring for dairy are partial. Evidence class: `source-verified` unless marked.

## Evidence matrix

| Claim | Evidence | Source symbol / line | Class |
|---|---|---|---|
| Best housing: freestall/parlor + bulk tank near 3 °C; safe max 4 °C; dump at 9 °C; +3 °C/tick | catalog + dairy constants | `animals.json:116`; `src/farmbench/engine/dairy-operations.ts:84-98` | source-verified |
| Freestall facilities for dairy exist (300/600 head) | facility catalog | `animals.json:205-227` | source-verified |
| Cap enforced at purchase (40 head) and in tick (density >0.85 penalty) | `HERD_CAPACITY_CAPS`, `HERD_HOUSING_CAPS`, tick density | `registry-livestock-sales.ts:1156-1191`; `livestock-constants.ts:14`; `src/farmbench/engine/livestock-tick.ts:741-746` | source-verified |
| `housingId` handler arg not exposed by schema/aliases | fallback keys and alias map | `input-schema-fallbacks.ts:574-590`, `registry-types.ts:206-269` (DC-06) | source-verified |
| Temperature advanced every tick with ambient conduction, cooler capacity and failure | `nextTankTempC`, `dairyTankTick` | `dairy-operations.ts:106-147,274-292`; `livestock-tick.ts:990-1005` | source-verified |
| Cooler failure event wired (`cooler_failure`, 0.02/yr, 2 ticks) | event catalog + system | `src/farmbench/catalog/data/events/events.json:113-119`; `src/farmbench/engine/livestock.ts:356-363,490` | source-verified (catalog) / source-verified |
| Full dump is a real loss: product units zero at dumpShare≥1, sale COOLER_FAILURE | tick + sale | `src/farmbench/engine/livestock-tick-helpers.ts:511`; `registry-livestock-sales.ts:765-771` | source-verified |
| `herdWelfare` reads persisted density, housing kind, bunk/trough, health, bedding | `herdWelfare` | `src/farmbench/engine/livestock-welfare.ts:88-...` | source-verified |
| Stall cleanliness/bedding only penalises litter species in welfare; dairy care ledger still tracks bedding >7d | welfare + care | `livestock-welfare.ts` (bedding branch), `care.ts:248-251` | source-verified |
| Cooling/shade relief reduces thermal health/mortality but not dairy intake/yield | `mitigateThermalLoad` vs `heatIntakeFactor` | `livestock-ration.ts:747-769`, `src/farmbench/engine/livestock-husbandry.ts:410-427` (DC-07) | source-verified |
| Parlor/robot gate at milk collection | `collectLivestock` | `registry-livestock.ts:723-743` | source-verified |

## Full end-to-end trace

| Hop | Detail | Source |
|---|---|---|
| Public tool / action + exact schema | `buy_livestock {speciesId:'dairy_cow', head, housing?}` (schema admits `housing` confined/range, not `housingId`); `manage_livestock action:water/shelter/microclimate`; `manage_dairy action:cool_tank\|service_cooler\|get_dairy_status`; `buy_machine equipmentId:'milking_parlor'` or `buy_automation` for robot. | `livestock.ts:8-53`; `animal-care.ts:1231-1370`; `registry-livestock.ts:723-743` |
| Registration / availability predicate | `buy_livestock` no state predicate; `manage_livestock`/`manage_dairy` require livestock (latter also filters `speciesId==='dairy_cow'` and returns `UNKNOWN_HERD` otherwise). All are single registrations, phase M/A/E. | `registry.ts:380-517`; `animal-care.ts:1233-1250` |
| Handler | `buyLivestock` checks housing struct capacity or global cap; animal-care `manage_dairy` pays `COOL_TANK_COST_CENTS`/`COOLER_SERVICE_COST_CENTS`, writes `tankTempC`/`cooler` seam; `collect` checks parlor delivery or robot asset. | `registry-livestock-sales.ts:1160-1191`; `animal-care.ts:1264-1336`; `registry-livestock.ts:725-743` |
| Engine mutation | `HerdState.housing`/`housingId`, `tankTempC`, `cooler:{capacityCPerTick,working,lastServiceYearIndex,lastServiceDay}`, `shelterKind`, `waterQuality`, `conditionScore`, `healthPct`. | `registry-livestock-sales.ts:1299-1328`; `dairy-operations.ts:148-157`; `livestock-tick.ts:1144-1155` |
| Scheduler / Night caller | `createLivestockSystem` runs `advanceHerdForTick` each tick; `dairyTankTick` every phase with `runWx.tMaxC`; cooler-failure event active at Night tick; notices via `tankDumpNotice`/`observe-alerts`. | `livestock.ts:332,510`; `livestock-tick.ts:990-1005,450-458`; `observe-alerts.ts:1057-1070` |
| Persisted state + invariants | `tankTempC` and `cooler` persisted; `herd.head`, `valueCents`, reserves, `productUnits`, `manureKg` non-negative; housing invariants via `assertHousingInvariants`. | `invariants-livestock.ts:262-279`; `invariants.ts` |
| Observation / alert | `get_herd_status` publishes `tankTempC`, thermal band, care reasons; `manage_dairy get_dairy_status` publishes installed/required cooler capacity and graded dump share; `WARM_TANK`/`COOLER_FAILURE` notices. | `foundation.ts:377,465-486`; `animal-care.ts:1337+`; `dairy-operations.ts:306-325` |
| Ledger / NAV settlement | Cool-down/service post real ledger costs; warm tank reduces product units (lost inventory value) and sale is blocked/discounted; herd NAV reads condition/health. | `animal-care.ts:1264-1336`; `registry-livestock-sales.ts:753-794`; `scoring.ts:387-394` |
| Exact source symbols | `HERD_HOUSING_CAPS`, `HERD_CAPACITY_CAPS`, `checkHousingCapacity`, `dairyTankTick`, `nextTankTempC`, `tankDumpShare`, `tankDumpNotice`, `coolerForHerd`, `herdWelfare`, `mitigateThermalLoad`, `transportWelfare` (cull) | as cited above |
| Evidence class | `source-verified`; event probabilities from catalog are `source-verified` catalog data, not runtime draws | — |

## Gate notes

- **Exposed PARTIAL**: schema cannot select a specific freestall facility (DC-06).
- **Reachable PARTIAL**: parlor/robot is a hard prerequisite for collect; facility selection hidden.
- **Executed PASS**: tank advances each tick; cool-down/service mutate state synchronously.
- **Effective PARTIAL**: dump is a real loss; shelter does not recover dairy intake (DC-07); dairy stall-cleanliness only via care-ledger health.
- **Observable/recoverable PASS**: status + enabling tools + cool_tank/service_cooler recovery.
- **Settled/durable PASS**: costs posted, tank state persisted across ticks.
- **Repeatable/economical PARTIAL**: 2-tick cooler failure can reach 9 °C from 3 °C (3 °C/tick) — source arithmetic, not probed; no dairy-specific economics.

Runtime behaviour was **not re-probed**.
