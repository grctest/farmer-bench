# Stage 4 — Weather and climate: good and bad

Determines whether cover-mix GDD basis/establishment gate, crusting, waterlogging, ET-deficit, heat, hail and frost are live for a cover_mix stand, and whether a biomass/termination forecast is published to time decisions.

## Persona question

With 0/25 °C × 750 GDD and no vernalization, can an agent use forecast weather to plan autumn biomass and spring termination, and do bad-weather mechanics actually change the stand?

## Evidence matrix

| Material claim | Class | Source symbol(s) | Status |
|---|---|---|---|
| GDD 0/25 °C, 750 target, no vernalization; °F input scaled ×1.8 not ±32 | source-verified | `cover_mix.json:4-10`; `catalog/crops.ts#assertCanonicalGddUnits:54-84`; `engine/phenology.ts#gddForDay:270-277` | Pass |
| 0 °C establishment/growth base consumed by `gddForDay` | source-verified | `engine/phenology.ts#gddForDay:270`, stand `baseTempC=0` from `crop-completion.ts:642` | Pass |
| `WATER_STRESS_KY`, `waterStressFactor`, `etDeficitFactor` price ET deficit | source-verified | `engine/yield.ts#WATER_STRESS_KY`, `#waterStressFactor`; `engine/agronomy.ts:1278-1283` (telemetry) | Partial — yield impact multiplied by 0 yield potential |
| Crusting: `CRUSTING_EMERGENCE`, `crustingEmergenceLossFraction`, `crustingStandFactor`, `replantTriggered`, `replantEconomics` | source-verified | `engine/timing-curves.ts#crustingStandFactor`, `#crustingEmergenceLossFraction`, `#replantTriggered`; `observability.ts:295` (`crustLossPct`, `replantRecommended`) | Partial (stand effect only; no economic value for null yield) |
| Waterlogging / `isTrafficable` wet threshold | source-verified | `engine/weather.md` (work windows), `soil.ts#isTrafficable`, `tile-drainage.ts#drainedWaterloggingFactor` | Pass (general physics) |
| Heat / hail / frost end window | source-verified | `timing-curves.ts#floweringHeatFactor`, `#frostKillFactor`; `weather.ts#hailDamageForField`; `agronomy.ts:1304-1308` | Partial (generic stage ladder) |
| Biomass/termination forecast published | source-verified | no tool publishes biomass or a termination deadline; `get_crop_guide` (`observability.ts:824-877`) has only generic stages | **Fail (CM-05)** |

## Full trace

- **Public tool/action + schema:** `get_forecast` / `get_climate` (`observe`, read-only), `get_field_status` (`observe`, field_id), `get_crop_guide` (`observe`, crop). Schemas generated from `tools/input-schema-fallbacks.ts#ALL_TOOL_ARG_KEYS`.
- **Registration/availability predicate:** `tools/registry.ts#TOOL_REGISTRY:380`, `#TOOL_BY_NAME:432-441`, `#providerVisibleTools:520`, `#availableToolsForState:498`; no cover-mix weather predicate.
- **Handler:** `getCropGuide` publishes generic stages and GDD target 750 only; `getFieldStatus` publishes `hailDamagePct`, `frostDamagePct`, `crustLossPct`, `replantRecommended`, `predictedFloweringDay`, `etDeficitFactor` (`observability.ts:295-305`) but no `forageKgHa`, biomass forecast or termination deadline.
- **Engine mutation:** `runTick` (`engine/tick.ts:80`) → agronomy night pass advances stand with `advanceStandDayWithClimate`/`gddForDay` and stress factors (`agronomy.ts:1290-1332`); weather losses affect `cumulativeQuality`, which is multiplied into a 0 yield potential for cover_mix — so no economic consequence.
- **Scheduler/Night caller:** `engine/weather.ts#dailyWeather`, `work-windows.ts#advanceWorkWindowNight` gate fieldwork; no cover-mix-specific Night caller.
- **Persisted state + invariants:** stand telemetry fields are bounded (`state/invariants.ts:89`); no cover-mix invariant.
- **Observation/alert:** weather alerts flow through `engine/observe-alerts.ts#noticeEnablingTool` / `buildObservation` (`observe.ts:1669`); none names cover-mix termination timing.
- **Ledger/NAV settlement:** none — weather damage to a null-price crop produces no cash or credit adjustment; failure paths reduce the (already zero) service credit nowhere (CM-01).
- **Exact source symbols:** `catalog/crops.ts:54`; `phenology.ts:270,280`; `agronomy.ts:1278-1332`; `timing-curves.ts#crustingStandFactor`, `#frostKillFactor`; `observability.ts:182,295,774,824`; `observe.ts:1669`.
- **Evidence class:** source-verified.

## Seven gates

| Gate | Verdict | Why |
|---|---|---|
| Exposed | Pass | Forecast/field-status tools registered. |
| Reachable | Pass | Read tools available in all phases. |
| Executed | Pass | Engine advances stand from seeded weather. |
| Effective | Partial | Physics runs but null yield makes economic stress inert; no termination forecast. |
| Observable/recoverable | **Fail** | No biomass or termination-deadline observation (CM-05). |
| Settled/durable | Partial | Stand telemetry persists; no economic consequence. |
| Repeatable/economical | Partial | Weather deterministic; economics unproven. |

## Stage verdict

- Technical support: **Partial** — weather physics present; cover-mix decision forecast absent.
- Economic viability: **Not verifiable** — no counterfactual run; no service credit to reduce.
