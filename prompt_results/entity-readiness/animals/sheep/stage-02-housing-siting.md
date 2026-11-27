# Stage 2 — Housing and siting (best and worst)

**Verdict:** Mostly functional. Housing caps and stocking penalties have live callers; siting/heat are disclosed before commitment. Residual: the buy-side species cap is bypassable through a housing structure (SH-03), and there is no dedicated pre-purchase sheep siting brief. Runtime not re-probed.

## Evidence matrix

| Claim | Exact source | Class |
|---|---|---|
| `housing: "pasture"` catalog row; 8-80 units | `src/farmbench/catalog/data/animals/animals.json:77-83` | source-verified |
| Housing cap 80 enforced in engine consumers | `src/farmbench/engine/livestock-constants.ts:7`; `src/farmbench/engine/livestock-tick.ts:747`; `src/farmbench/engine/livestock-welfare.ts:93` | source-verified |
| Housing structures gate headroom at purchase | `src/farmbench/tools/livestock/registry-livestock-sales.ts:1164-1191` (`checkHousingCapacity`) | source-verified |
| Pasture capacity/paddock rest reach tick | `src/farmbench/engine/livestock-tick.ts:822-830` (`grazingDensity`, `overstockingConditionPenalty`, `overstockingMortalityUplift`) | source-verified |
| Paddock rest constants and rotation | `src/farmbench/engine/grazing.ts` (`PADDOCK_REST_DAYS_REQUIRED`, `RESIDUAL_MIN_CM`, `checkRotation`, `grazePaddock`) — mapped in `lat.md/livestock-systems.md:35` | committed-artifact + source-verified via tick import |
| `shearReliefActive` is real state, triggered by shearing, gated to sheep | `src/farmbench/engine/livestock-husbandry.ts:1383-1393`; set by `src/farmbench/engine/animal-enterprises.ts:214` and `src/farmbench/tools/registry/animal-care.ts:345` | source-verified |
| Hot conditions without relief raise strike and health risk | `src/farmbench/engine/livestock-husbandry.ts:653-672`, `:406-426` | source-verified |
| Heat/weather disclosed in observation | `src/farmbench/engine/observe-views.ts:1613-1630` (THI/heat danger), `:1490-1505` (forecast) | source-verified |

## Full trace

- **Public tool / exact schema.** `buy_livestock` with `housing` (`confined`|`range`) and optional `housingId`/`housing_kind` aliases; generated closed schema via `COMMON_TOOL_ARG_KEYS` (`input-schema-fallbacks.ts:564`, `:517`). `manage_livestock action=shelter` (`shelterKind: open/windbreak/shelter/barn`) — `src/farmbench/tools/livestock/livestock.ts:17`. `graze_paddock`/rest tools live in the field/animal expansion family. `shear_wool` (`registry/crop-animal-expansion.ts:333`) triggers heat relief through `care.lastShearYearIndex`/`lastShearDay`.
- **Registration / availability.** `buy_livestock` always visible (`livestock.ts:24-34`); `manage_livestock` gated on `state.livestock.length > 0` (`:18`); `shear_wool` has no predicate (`crop-animal-expansion.ts:333-354`).
- **Handler.** `buyLivestock` validates housing value (`registry-livestock-sales.ts:1142-1155`), resolves structure (`:1164`), calls `checkHousingCapacity` (`:1172`), otherwise falls back to species cap (`:1185`). Purchased herd stores `housing` and optional `housingId` (`:1312-1313`).
- **Engine mutation.** `advanceHerdForTick` at `livestock-tick.ts:536`: `housingCap = HERD_HOUSING_CAPS[speciesId] ?? 100` (`:747`); grazing density penalty (`:822-830`); winter ration top-up from inventory (`:847-884`); hazard lot notice (`:931-940`); thermal bands from weather (`:178` via `thermalBandsForDay`). `herdDiscipline` applies shear-relieved intake at `livestock-husbandry.ts:406-426`.
- **Scheduler/Night caller.** `herdDiscipline` is invoked from the tick at `livestock-tick.ts:595-606` and only applies when `night` (`:607-608`). Grazing rotation is a tool/seam action; no work order binds it (same capacity caveat as stage 7).
- **Persisted state + invariants.** `herd.housing`, `housingId`, `feedReserveKg`, `conditionScore`, `care.lastShearYearIndex/day` are persisted. `assertLivestock` bounds reserves/health (`invariants-livestock.ts:262-279`); housing invariant in `assertHousingInvariants` (`invariants-livestock.ts:263`).
- **Observation / alert.** `get_observation`/`buildObservation` publishes weather outlook and heat danger (`observe-views.ts:1490-1505`, `:1613-1630`), feed/water reserve days (`:1425-1476`), and fly-season status (`:1713`). Heat window is therefore visible before the agent commits stock or shears.
- **Ledger / NAV settlement.** Overstocking changes condition/health/mortality and thus herd value through `updateLivestock`/`applyMortalityWriteDown` (`livestock.ts:158`, `:294-316`) and `livestockNavValueCents` (`scoring.ts:389-394`, `zone-observability.ts`). No separate cash posting for sitting.
- **Exact source symbols.** `HERD_HOUSING_CAPS` `livestock-constants.ts:7`; `advanceHerdForTick` `livestock-tick.ts:536`; `grazingDensity`/`overstockingConditionPenalty` `:822-825`; `shearReliefActive` `livestock-husbandry.ts:1383`; `thermalBandsForDay` `livestock-ration.ts:791`; `buildObservation` `observe.ts:1669`.
- **Evidence class.** source-verified; grazing constants also documented as committed-artifact in `lat.md/livestock-systems.md:35`.

## §3 specific checks

- **Best housing** = well-managed pasture with rest: reachable through grazing tools; tick rewards pasture feed and condition (`:822-825`, `:1060-1074`).
- **Worst housing** = overstocked/continuous grazing: `overstockingConditionPenalty`/`overstockingMortalityUplift` are live at `:823-830`. Wet lying area: `FLY_SEASON_MIN_TEMP_C` + precipitation gate (`wetMonth: weather.precipMm > 3`, `livestock-husbandry.ts:277`) feed strike penalty. Heat-exposed without relief: `heatIntakeFactor` (`:410-426`) and strike (`:658-672`) apply. Pass with the caveat that strike penalties require an active `herd.parasiteProgramme` seam (`:251-284`) — an opt-in handle, so unmanaged flocks keep legacy dynamics.
- **Siting disclosed before committing stock:** weather/heat/fly views exist in observation (`observe-views.ts:1490-1630`), but there is no sheep-specific pre-purchase siting brief. Partial.
- **Cap enforcement:** see SH-03 (High) — housing-supplied purchase skips `HERD_CAPACITY_CAPS`.
