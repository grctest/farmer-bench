# Stage 2 — Housing and siting, best and worst

**Stage verdict: Partially functional.** Housing kind (`confined`/`range`) and `housingId` are persisted on the herd; shelter kind is a live thermal lever and stocking density above 85% of the 100-head cap costs condition and lives at Night. But facility assignment is not exposed in the provider schema, the facility capacity table is not read by acquisition or the tick, and ventilation has no effect on thermal outcome. Evidence class: `source-verified`; runtime not re-probed.

## Evidence matrix

| Claim | Evidence class | Source symbol | Result |
|---|---|---|---|
| `HERD_HOUSING_CAPS.swine = 100` read by acquisition and tick | source-verified | `engine/livestock-constants.ts:13`; acquisition bypass at `registry-livestock-sales.ts:1167-1191`; tick use `livestock-tick.ts:747-750` | partial (**SW-01**) |
| Facility variants distinct/resolvable with own capacities and costs | source-verified | `animals.json:167-203`; `parseAnimalCatalog` facility validation `animals.ts:31-43` | pass as data |
| Non-existent / full facility rejected | source-verified | `registry-livestock-sales.ts:1164-1184` (`checkHousingCapacity`) | pass when `housingId` reaches handler |
| `herdWelfare` computes from persisted housing/density/ventilation | source-verified | `livestock-welfare.ts:88, 231, 280-282`; `observe-views.ts:124` reads trough spaces/head; no ventilation term | **fail (SW-07)** |
| Ventilation/water levers change thermal outcome in the same tick | source-verified | `livestock-tick.ts#thermalReserveForHerd:163-249` uses weather + `herd.shelterKind` only; `livestock-ration.ts#heatIntakeFactor:727-731` takes `tMaxC` only; `automation-effects.ts:268,460` is an optional asset effect | **fail (SW-07)** |
| Overcrowding has real Night mortality/condition cost | source-verified | `livestock-tick.ts:747-750` (`overstock`), `adjustedHealthPct:299-319`, `finalizeHerdTick:353+` | pass |
| Siting beside well/neighbour/sensitive crop with setback enforced | source-verified | `manure-application.ts#manureSetbackCheck`, `#MANURE_SETBACK_M`; applied only on manure application, not at acquisition | partial (stage 10) |

## Public tool / action and exact schema

- `buy_livestock` — `housing` (`confined|range`) is admitted by `COMMON_TOOL_ARG_KEYS`; `housingId` is **not** admitted by the generated provider schema (`registry.ts:243-256`, `input-schema-fallbacks.ts`).
- `manage_livestock action:shelter` with `shelterKind: open|windbreak|shelter|barn` (`livestock.ts:17`); `action:microclimate` with `brooderTempC`, `creepZoneWarmed`, `predatorProofed` — these keys are present in `COMMON_TOOL_ARG_KEYS`/`V6_MANAGE_LIVESTOCK_ACTION_KEYS`.
- `create_housing` / `manage_housing` (`tools/registry/housing.ts:152-201`) accept a caller-supplied positive safe-integer `capacityHead` (`engine/housing.ts:302-307`).
- `buy_automation` with `ventilation_controller` asset (`automation-assets.ts:18,89`) is the only live ventilation lever, and it is an optional purchased asset, not a per-herd housing action.

## Registration / availability predicate

`manage_livestock` gated on `state.livestock.length > 0` (`livestock.ts:18`); `buy_livestock` ungated (`:32`); housing tools registered in `registry.ts:144` (`housingToolEntries`). Phase M/A/E for livestock; `automation` Night pass in `labor-system.ts#runNightDomainPasses`.

## Handler

`buyLivestock` resolves `housingStruct = state.housings?.find(id)` and calls `checkHousingCapacity(housingStruct, assigned, head)` (`registry-livestock-sales.ts:1164-1184`); otherwise falls back to `HERD_CAPACITY_CAPS` 100-head check (`:1185-1191`). `manageLivestock` shelter/microclimate actions write `herd.shelterKind`/microclimate seams. `create_housing` writes `capacityHead` from the caller.

## Engine mutation

`herd.housing`, `herd.housingId`, `herd.shelterKind`, `herd.predatorProofed`, `herd.waterQuality`, `state.housings[].capacityHead`, `herd.feedReserveKg`/`waterReserveL`.

## Scheduler / Night caller

`runTick:80` → `createLivestockSystem:332` → `advanceHerdForTick:536` each phase; wind-chill relief and `mitigateThermalLoad` at `thermalReserveForHerd:163-223` (Night notices `THERMAL_SHELTERED`, `COLD_STRESS_DANGER`); density penalty `:747-750`; `runNightAutomations` (`automation.ts:519`) applies optional ventilation assets.

## Persisted state + invariants

`invariants-livestock.ts:113-121` validates `shelterKind ∈ {open,windbreak,shelter,barn}` and `predatorProofed` boolean; `invariants.ts:89-118` checks ledger/ids; `waterQuality` bounded in `invariants-livestock.ts:52-76`.

## Observation / alert

`observe-views.ts:1613-1654` publishes herd heat-stress index, thermal threshold, `heaterEffective`; `:1942-1982` publishes care-due reasons; `observe-alerts.ts:966` frozen-water alert, `:1103-1109` disease/critical-health alert. No ventilation-specific herd alert exists.

## Ledger / NAV settlement

Housing capital is a structure asset priced in NAV (`scoring.ts` structure buckets); confinement indoor ventilation cost exists only for grazing economics (`grazing.ts:101, 852-891`), not for a bought swine herd's daily tick.

## Exact source symbols

`registry-livestock-sales.ts#buyLivestock:1114` (`:1164-1191`); `engine/livestock-constants.ts#HERD_HOUSING_CAPS:7`; `engine/livestock-tick.ts#thermalReserveForHerd:163`, `#advanceHerdForTick:536` (`:744-750`); `engine/livestock-welfare.ts#herdWelfare:280`; `engine/livestock-ration.ts#heatIntakeFactor:727`; `engine/automation-effects.ts:268,460`; `engine/housing.ts#checkHousingCapacity`; `tools/registry/housing.ts:152`.

## Gaps

- **SW-01 (High)** — facility capacities (1000/2400/3500) are used only by MMP; a caller-created housing with large `capacityHead` lets a purchase exceed 100 head.
- **SW-06 (Medium)** — `housingId` not provider-advertised, so facility siting is unreachable from a native tool call even though dispatcher accepts it.
- **SW-07 (Medium)** — ventilation/water levers do not change thermal outcome in the tick; only weather temperature and `shelterKind` do.
