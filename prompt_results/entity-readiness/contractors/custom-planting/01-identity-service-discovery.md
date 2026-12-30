# Stage 1 — Identity, service ID and how the agent discovers it

Evidence class for this stage: **source-verified** only.

## Verdict

**Fully functional** (source-verified). The service is a first-class, single-registration contractor service with the published constants and two read surfaces; it is distinct from `drill`.

## Evidence matrix

| Check | Reality in current source | Basis |
|---|---|---|
| Service ID is exactly `plant` | `'plant'` in `CONTRACTOR_SERVICE_IDS` (`contractor-capacity.ts:31-41`) and `ContractorService` union (`:19-28`) | source-verified |
| Display name | `CONTRACTOR_SERVICE_LABELS.plant = 'Custom planting'` (`contractor-capacity.ts:44-56`), re-exported `machinery.ts:25`, `registry.ts:74-79` | source-verified |
| Base rate 3200¢/acre | `BASE_RATE_CENTS.plant = 3200` (`contractor-capacity.ts:100-110`) | source-verified |
| Peak week 6 | `PEAK_WEEK.plant = 6` (`contractor-capacity.ts:114-124`) | source-verified |
| Spread weeks 3 | `SEASON_SPREAD_WEEKS = 3` (`contractor-capacity.ts:127`) | source-verified |
| Pool 30 crew-days | `BASE_POOL_CREW_DAYS.plant = 30` (`contractor-capacity.ts:130-140`) | source-verified |
| Operation mapping | `CONTRACTOR_SERVICE_FOR_OPERATION.plant = 'plant'` (`contractor-capacity.ts:64-72`) | source-verified |
| Enabling tool | `CONTRACTOR_SERVICE_ENABLING_TOOL.plant = 'plant_field'`, `drill = 'plant_field'` (`contractor-capacity.ts:78-90`) | source-verified |
| Exposed once, complete schema | one `hire_contractor` entry (`machinery/hire-contractor.ts:231-...`), one `get_contractor_market` (`machinery.ts:2078-2111`), one `cancel_contractor_booking` (`machinery.ts:2117-2165`); no duplicate names in `src/` | source-verified |
| Provider-visible | `machineryToolEntries` is folded into `orderedTools` (`registry.ts:190`), `providerVisibleTools` filters only `placeholder`/`agentSafe` (`registry.ts:1000-1008`); neither entry is placeholder | source-verified |
| Schema admits handler args | `input-schema-fallbacks.json` `hire_contractor` includes `service`, `fieldId`, `acres`, `bookOnly`, `startDay`, `endDay`, `boundaryId`, `grade`, `cancellationPct`, `rateCentsPerAcre`, `rate`, `lotId`, `bushels`, `machine_id`, `operator_id`; `CONTRACTOR_BOOKING_HANDLER_ARG_KEYS` adds `cropId`, `crop_id`, `seedUnits`, `seedUnit`, `seed_unit`, `seedLotId`, `rateLPerAcre` aliases (`input-schema-fallbacks.ts:1570-1590`); `plant_field` adds `contractorBookingId`/`bookingId` aliases (`:1584-1589`) | source-verified |
| Required alternatives | `REQUIRED_TOOL_ARGS.hire_contractor` = `[service|operation]`, `[fieldId|field_id]`; `plant_field` = `[field_id|fieldId]`, `[crop|cropId|crop_id]`, `[seed_units|seedUnits]` (`registry.ts:520-545`) | source-verified |
| 8-week quotes on `get_machinery_status` | `contractorMarketView(state, seed, 8)` (`machinery.ts:671`) → `contractor.quotes[].weeks` with 8 rows | source-verified |
| Shared market + source | `get_shared_market` publishes `contractorSource` `'npc_arena'` \| `'seeded_regional_market'` (`foundation.ts:978-981`, `1062-1065`) and the detailed `contractor` block defaulting to `plant` (`foundation.ts:968-1071`) | source-verified |
| Hidden when external labour off | `available: externalLaborAllowed` (`hire-contractor.ts:238`), registry filter (`registry.ts:1109-1111`), dispatcher refusal `EXTERNAL_LABOR_DISABLED` (`dispatcher.ts:1234-1244`; gate list `tool-codes.ts:96-102`) | source-verified |
| Distinct from `drill` | separate id, base 3200 vs 2800, pool 30 vs 20, separate seeded draw (service is part of `rngPhaseCoordinate`), separate observation quote rows; both map to `plant_field` by design | source-verified |

## Trace

- Registry: `TOOL_REGISTRY` ← `orderedTools` ← `machineryToolEntries` (`machinery.ts:640+`, `:2078+`, `:2117+`, and `hireContractorToolEntry`, `machinery/hire-contractor.ts:231`).
- Read tools: `get_machinery_status` (`machinery.ts:645`) builds `contractorMarketView`; `get_contractor_market` (`machinery.ts:2081`) builds the same view; `get_shared_market` (`foundation.ts:224`) builds `serviceWeeks` + per-service `contractorCapacity`.
- Booking tool: `hire_contractor` (`machinery/hire-contractor.ts:234`) with `phase: 'M/A/E'` and `available: externalLaborAllowed`.
- Cancellation tool: `cancel_contractor_booking` (`machinery.ts:2118`), `phase: 'M/A/E'`.

## Notes

- The prompt cites `src/farmbench/tools/registry/machinery.ts#CONTRACTOR_SERVICES`; it exists as a module-private `readonly ContractorService[]` (`machinery.ts:413-423`) used only by `contractorMarketView`. The public display-name map is `CONTRACTOR_SERVICE_LABELS` in `contractor-capacity.ts`. A prior audit's F-01 ("symbol present but not exported") is therefore not a defect; the symbol is intentionally internal.
- `get_machinery_status` exposes the 8-week quote surface (`weeks` on each row); `get_shared_market` exposes both the source and per-service capacity.
