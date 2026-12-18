# Stage 3 — Weather adjustment

Persona question: do heat-intake and frozen-water effects reach the herd tick, and is there a real recovery path (`manage_water`/thaw/treat/repair, `repair_infrastructure_asset`) for a failed `water_system`?

## Evidence matrix

| Gate | Result | Evidence class | Source |
|---|---|---|---|
| Exposed | Pass | source-verified | `manage_water` (livestock.ts L181-199, M/A/E) and `manage_livestock action=water` (same handler `waterLivestock`); `get_winter_ration` (field-work.ts L1840) thermal read; `repair_infrastructure_asset` named as enabling tool (registry-livestock.ts L2145). |
| Reachable | Pass | source-verified | Water actions require a `water_system` structure (opening includes one, scenario.ts L146-153); fill refused under `stockWaterOutage` with `manage_water_ops` enabling hint (registry-livestock.ts L2110-2123); failed system blocks all actions except `repair` (L2136-2148). |
| Executed | Pass | source-verified | `waterLivestock` fill/test/treat/thaw/repair branches (registry-livestock.ts L2082+); heat math in `heatFactorForHerd`/`heatIntakeFactor` (`livestock-ration.ts#heatFactorForHerd` L1022, `#heatIntakeFactor` L936); thermal bands via `thermalBandsForDay` (L1121); freeze via `waterFreezeFraction` (`livestock-reserves.ts` L100). |
| Effective | Pass | source-verified | `herdDiscipline` heat leg always on when tMaxC≥32 (`livestock-husbandry.ts#herdDiscipline` L216-240) feeding `gainMultiplier`/`yieldMultiplier` → `finalizeHerdTick`. Freeze reduces usable water in `waterAvailabilityForHerd` (`livestock-tick-helpers.ts#waterAvailabilityForHerd` L183) and is logged in discipline (husbandry L494-507). `sizeWater` acts through `sizingShare` plus a separate flat trough health penalty (husbandry L474-491) — matches the narrowed RF-07 note. |
| Observable / recoverable | Pass | source-verified | `get_winter_ration` returns thermal `ration`, `waterHeated`, `heatingEnablingTool`; discipline notices name the lever (`post a heater before intake drops`, L504). `repair_infrastructure_asset` and `manage_livestock waterAction:repair` both clear a failed system. |
| Settled / durable | Pass | source-verified | test/treat/thaw/repair post balanced ledger entries and derive `finance.cashCents` from the posted balance (registry-livestock.ts L2165-2214, L2257-2288, L2304-2344, repair L2358+). |
| Repeatable / economical | **Partial** | source-verified | The paid `thaw` action charges `WATER_THAW_CENTS_PER_HOUR × hours` and persists `heated:true` (L2291-2356), but `waterAction=test` with caller `heated:true` persists the same `heated:true` + `frozenFraction:0` for only the lab fee (L2178-2204) — see finding RF-N1 (High). |

## Full trace

- **Public tool/action + schema:** `manage_water` (description: "fill reserves ... thaw frozen waterers, test quality, treat unsafe water or repair a failed water system", livestock.ts L189); `manage_livestock action=water` accepts `waterAction` (`fill|test|treat|thaw|repair`), `quantityL`, `nitratePpm`, `salinityPpt`, `heated`, `troughSpaces`, `flowLpm` (WATER_ACTION_ARG_KEYS in `input-schema-fallbacks.ts` L26-35, merged for both tool names at L314-324).
- **Registration/availability predicate:** both entries in `livestockToolEntries`, `available: state.livestock.length > 0`, `prerequisite: 'livestock'`.
- **Handler:** `waterLivestock` (registry-livestock.ts#L2083). `repair_infrastructure_asset` is a separate infrastructure tool (`lat.md/tool-plumbing.md#System tool groups`) that clears the failed structure.
- **Engine mutation:** `waterQuality` seam `{qualityScore, frozenFraction, nitratePpm, salinityPpt, heated, testedYearIndex, testedDay}` (registry-livestock.ts L2193-2204); reserve fill capped at current-day need (`livestock-reserves.ts#LIVESTOCK_DROUGHT_WATER_NEED_MULTIPLIER`, lat.md/nutrient-herd-detail.md#Reserves and mortality).
- **Scheduler/Night caller:** `advanceHerdForTick` runs `thermalReserveForHerd` (`livestock-tick.ts#LthermalReserveForHerd`, call L830-845) and `herdDiscipline` (L855); `waterAvailabilityForHerd` (`livestock-tick-helpers.ts` L183) derives drinkable share from freeze + quality + trough sizing.
- **Persisted state/invariants:** `HerdState.waterReserveL`, `waterQuality`, structure `condition`; invariants on commit/tick.
- **Observation/alert:** `get_winter_ration` (field-work.ts L1890) and `reserveQualityReport` alerts (`FROZEN_WATER`, low cover); enabling tools named.
- **Ledger/NAV settlement:** each water money action posts a balanced entry (see above) and cash is re-derived from ledger, so the next tick's cash/ledger invariant holds.
- **Exact source symbols:** `livestock.ts#manage_water`, `registry-livestock.ts#waterLivestock`, `livestock-ration.ts#heatIntakeFactor`/`#heatFactorForHerd`/`#thermalBandsForDay`/`#sizeWater`, `livestock-reserves.ts#waterFreezeFraction`, `livestock-tick-helpers.ts#waterAvailabilityForHerd`, `livestock-husbandry.ts#herdDiscipline`, `water-operations.ts#waterSystemStatus`, `livestock-husbandry.ts#stockWaterOutage`.

**Stage verdict: partially functional** — heat and freeze are live and recovery exists, but the `test` action admits a free `heated` flag that bypasses the paid thaw path (RF-N1, High). **Evidence class: source-verified.**
