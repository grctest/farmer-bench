# Stage 1 — Identity, service ID and discovery

## Verdict

**Fully functional** (source-verified), with Low drift F-11.

## Scope

Verify `drill` is a distinct published service with the documented constants
and display name, is exposed once with a complete schema, is discoverable via
the market tools, and is hidden when external labour is disallowed.

## End-to-end trace

| Layer | Source | Detail | Evidence |
|---|---|---|---|
| Service id | `src/farmbench/engine/contractor-capacity.ts#ContractorService` (line 19), `#CONTRACTOR_SERVICE_IDS` (line 31) | Union and published id list include exactly one `drill` | source-verified |
| Display name | `contractor-capacity.ts#CONTRACTOR_SERVICE_LABELS` (line 55) | `drill: 'Custom drilling'` | source-verified |
| Base rate | `contractor-capacity.ts#BASE_RATE_CENTS` (line 109) | `drill: 2800` (plant is `3200`) | source-verified |
| Peak week | `contractor-capacity.ts#PEAK_WEEK` (line 123) | `drill: 6` | source-verified |
| Spread | `contractor-capacity.ts#SEASON_SPREAD_WEEKS` (line 127) | `3` | source-verified |
| Pool base | `contractor-capacity.ts#BASE_POOL_CREW_DAYS` (line 139) | `drill: 20` (plant is `30`) | source-verified |
| Enabling tool | `contractor-capacity.ts#CONTRACTOR_SERVICE_ENABLING_TOOL` (line 89) | `drill: 'plant_field'` | source-verified |
| Operation mapping | `hire-contractor.ts` `opMap` (~line 902) | `drill: 'plant'` (shared with `plant`) | source-verified |
| Tool registration | `machinery.ts#machineryToolEntries` → `hireContractorToolEntry` (order 72), `getContractorMarketToolEntry` (order 71.9), `cancel_contractor_booking` (order 72.5) | Single occurrence for each tool name; `TOOL_REGISTRY` throws on duplicate names | source-verified |
| Schema | `registry.ts#exportToolSchemas` + `input-schema-fallbacks.ts#fallbackArgKeysFor` | Generated closed schema for `hire_contractor`; required alternatives `(service|operation)` and `(fieldId|field_id)`; includes `startDay`, `endDay`, `bookOnly`, `acres`, `boundaryId`, `grade`, `cancellationPct`, `cropId`, `seedUnits`, `seedUnit`, `seedLotId`, `rateCentsPerAcre`, `rate`, spray/haul extras | source-verified |
| Availability (phase) | `hire_contractor` phase `M/A/E`; `get_contractor_market` phase `*`; `cancel_contractor_booking` phase `M/A/E` | Dispatcher `isToolAvailableInPhase` → `PHASE_NOT_ALLOWED` | source-verified |
| Availability (external labour) | `hire-contractor.ts` `available: externalLaborAllowed` + `registry.ts#availableToolsForState` (line ~1109) + `tool-codes.ts#EXTERNAL_LABOR_GATED_TOOLS` + dispatcher gate | `hire_contractor` hidden from provider list and rejected `EXTERNAL_LABOR_DISABLED` when `allowExternalLabor === false` | source-verified |
| 8-week quote surface | `machinery.ts#contractorMarketView` (line 446), `get_machinery_status` (line 644), `get_contractor_market` (line 2080) | Both publish rows for all 9 `CONTRACTOR_SERVICES` with 8 weeks each (`weeks`, `poolCrewDays`, `bookedCrewDays`, `seededBookedCrewDays`, `remainingCapacityPct`, `availableCrewDays`, `quotedRateCents`) | source-verified |
| Shared market source | `foundation.ts#sharedMarketReport` (line ~965) | `contractorSource` is `npc_arena` when competitors exist else `seeded_regional_market`; `drill` is in `PUBLISHED_CONTRACTOR_SERVICES` (`advanced-systems.ts#PUBLISHED_CONTRACTOR_SERVICES`) | source-verified |
| Distinct from `plant` | `BASE_RATE_CENTS`/`BASE_POOL_CREW_DAYS`/labels | `drill` 2800/20 vs `plant` 3200/30; separate service ids and pools; not an alias | source-verified |

## Evidence matrix

| Claim | Evidence class | Source |
|---|---|---|
| `drill` id/constants/label are the live values | source-verified | `contractor-capacity.ts` lines 19–140 |
| `drill` registered once with complete schema | source-verified | `machinery.ts`, `hire-contractor.ts`, `registry.ts`, `input-schema-fallbacks.ts` |
| `get_machinery_status` publishes 8 drill weeks | source-verified | `machinery.ts` `contractorMarketView` + `status` data |
| `get_shared_market` publishes `contractorSource` | source-verified | `foundation.ts#sharedMarketReport` |
| `hire_contractor` hidden when external labour off | source-verified | `registry.ts#availableToolsForState` + dispatcher |
| `CONTRACTOR_SERVICES` is exported | not exported | F-11 |

## Findings

- **F-11 (Low):** `CONTRACTOR_SERVICES` is module-local and holds ids only;
  labels live in `CONTRACTOR_SERVICE_LABELS`.
- **F-09 (Low):** next-year quotes use the current year's seeded pool.

## Notes

- `drill` is distinct from `plant` by identity/rate/pool, but shares the
  `plant` work-order operation and `plant_field` enabling tool (F-13).

