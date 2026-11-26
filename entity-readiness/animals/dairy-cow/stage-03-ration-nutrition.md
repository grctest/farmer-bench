# Stage 3 — Ration and nutrition (good and bad TMR)

**Stage verdict: Partially functional (technical).** The four TMR components, component-omission yield penalty, heat intake depression, water sizing, FCR/growth curve and colostrum window are live. Missing TMR components do **not** cut health, only yield. Evidence class: `source-verified` unless marked.

## Evidence matrix

| Claim | Evidence | Source symbol / line | Class |
|---|---|---|---|
| `SPECIES_RATIONS.dairy_cow` requires `tmr-ration` with substitutes hay/silage/cattle-grain/mineral-mix | ration table | `src/farmbench/engine/livestock-ration.ts:89-93` | source-verified |
| `TMR_COMPONENTS` enumerates all four farm-mixed components | component list | `livestock-ration.ts:97-102` | source-verified |
| Missing component reduces output: 0.75 substitute-only, 0.5 none; complete TMR alone =1 | `evaluateRation` | `livestock-ration.ts:179-231` | source-verified |
| Dairy yield multiplier applies completeness; **health penalty not applied** | `herdDiscipline` | `src/farmbench/engine/livestock-husbandry.ts:202-215` (DC-05) | source-verified |
| 1.1 yield bonus for fed TMR persisted stamp | `productUnitsPerHead` | `src/farmbench/engine/livestock-tick-helpers.ts:529-534` | source-verified |
| 22 kg/day feed and 80 L/day water consumed in production math | catalog + tick feed/water need | `animals.json:120-121`; `livestock-tick.ts:328,981,1070-1074` | source-verified |
| FCR 6.5, 40→680 kg over 730 days, 2190-day lifespan | growth curve | `src/farmbench/engine/livestock-growth.ts:100-111` | source-verified |
| `heatIntakeFactor` depresses intake from 32 °C to 0.7 at 38 °C | ration helper | `livestock-ration.ts:727-731` | source-verified |
| Water sizing: 10 head per space for dairy | `sizeWater` | `livestock-ration.ts:358-380` | source-verified |
| Colostrum window = 2 days, live `give_colostrum` action | nutrition + followup | `src/farmbench/engine/livestock-nutrition.ts:27,403`; `src/farmbench/tools/livestock/registry-livestock-followups.ts:789-841` | source-verified |
| Mouldy feed / abrupt switch health hazards live | `assessFeedHazard` | `livestock-ration.ts:261-...`; `registry-livestock.ts:430-...` | source-verified |

## Full end-to-end trace

| Hop | Detail | Source |
|---|---|---|
| Public tool / action + exact schema | `manage_livestock action:feed` accepts `components`, `rationId`, `inventoryLotId`, `quantityKg`, `bunkCmPerHead`, `transitionDays`, `moldRisk`; `manage_water`; `husbandry_task feed\|water`; `manage_livestock action:colostrum`. Schema key set includes these names via `COMMON_TOOL_ARG_KEYS`/`V6_MANAGE_LIVESTOCK_ACTION_KEYS`. | `livestock.ts:8-53`; `input-schema-fallbacks.ts:422-449,574-590`; `registry-types.ts:206-269` |
| Registration / availability predicate | `manage_livestock`/`manage_water` available when `state.livestock.length > 0`; `husbandry_task` likewise. Single registrations, M/A/E. | `livestock.ts:18,45`; `animal-care.ts:223` |
| Handler | `feedLivestock` resolves lot(s), checks quarantine/ration card, debits inventory, stamps `feedLot` with components/rationId/transition/moldRisk; `giveColostrum` within window. | `registry-livestock.ts:301-...`; `registry-livestock-followups.ts:789-841` |
| Engine mutation | `herd.feedLot`, `feedReserveKg`/`feedReserveValueCents`, `waterReserveL`, `waterQuality`, `conditionScore`, `healthPct`, `colostrum` seam. | `registry-livestock.ts:553-627`; `livestock-tick.ts:1060-1068` |
| Scheduler / Night caller | `herdDiscipline` runs each tick (Night penalties) reading persisted `feedLot`; `herdSufficiency` computes feed/water sufficiency and `milkFeedFactor`; yield applied in `productUnitsPerHead`. | `livestock.ts:510`; `livestock-husbandry.ts:202-215`; `livestock-tick.ts:943-1049` |
| Persisted state + invariants | Feeds/water/product/animal quantities non-negative and finite; lot quantities safe; genetics ledger cap. | `invariants-livestock.ts:265-273`; `invariants.ts:811` |
| Observation / alert | `get_herd_status` care reasons (due feed/water/bedding), ration completeness notices from `herdDiscipline`, thermal/heat alert with enabling tool. | `care.ts:235-280`; `livestock-husbandry.ts:209-215,422-426`; `foundation.ts:363-486` |
| Ledger / NAV settlement | Feed lots debited at book value (`feed` ledger account); care feed credits posted; herd feed-reserve value counted in NAV. | `care.ts:441-446`; `scoring.ts:457` |
| Exact source symbols | `SPECIES_RATIONS`, `TMR_COMPONENTS`, `evaluateRation`, `assessFeedHazard`, `heatIntakeFactor`, `sizeWater`, `SPECIES_GROWTH_CURVES`, `weightAtAgeKg`, `COLOSTRUM_WINDOW_DAYS`, `giveColostrum`, `herdDiscipline`, `herdSufficiency` | as cited above |
| Evidence class | `source-verified` throughout; 22 kg / 80 L / FCR 6.5 are catalog data (`source-verified` catalog row) | — |

## Gate notes

- **Exposed/Reachable/Executed PASS**: all four components and substitute SKUs are buyable/expressible; feeding debits real inventory.
- **Effective PARTIAL**: yield penalty live; health half missing (DC-05); heat intake live; colostrum path live.
- **Observable/recoverable PASS**: missing lines named in notices; complete ration clears the penalty next tick.
- **Settled/durable PASS**: feed debits and reserve values persist; FCR/growth used in gain math.
- **Repeatable/economical PASS (technical)**: a second feed cycle works; economics not separately measured (DC-13).

Runtime behaviour was **not re-probed**.
