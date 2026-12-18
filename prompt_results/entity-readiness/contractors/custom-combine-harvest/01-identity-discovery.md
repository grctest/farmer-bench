# Stage 1 - Identity, service ID and how the agent discovers it

**Gate (Exposed):** exactly one registry entry; correct phase/domain; provider-visible; exported schema admits every handler action, argument, alias and required alternative; no placeholder or shadow registration.

## Evidence matrix

| Check | Evidence | Class |
|---|---|---|
| Service id is exactly `combine_harvest` | `src/farmbench/engine/contractor-capacity.ts#CONTRACTOR_SERVICE_IDS` (lines 27-37) includes `combine_harvest`; `ContractorService` union lines 15-24 | source-verified |
| Display name | `CONTRACTOR_SERVICE_LABELS.combine_harvest = 'Custom combine harvest'` (`contractor-capacity.ts:40-52`); a second identical table exists at `src/farmbench/tools/registry/machinery.ts:415-425` | source-verified |
| Base rate 3,500c/acre | `BASE_RATE_CENTS.combine_harvest = 3500` (`contractor-capacity.ts:80-90`) | source-verified |
| Peak week 30 | `PEAK_WEEK.combine_harvest = 30` (`contractor-capacity.ts:94-104`) | source-verified |
| Spread 3 weeks | `SEASON_SPREAD_WEEKS = 3` (`contractor-capacity.ts:107`) | source-verified |
| Base pool 24 crew-days | `BASE_POOL_CREW_DAYS.combine_harvest = 24` (`contractor-capacity.ts:110-120`) | source-verified |
| Operation is harvest | `opMap.combine_harvest = 'harvest'` (`src/farmbench/tools/registry/machinery/hire-contractor.ts:789-799`); Night maps it in `contractorBookingWorkOrder` (`src/farmbench/engine/coop-system.ts:861-871`) | source-verified |
| One booking registration | `hireContractorToolEntry` (`hire-contractor.ts:199`) appears once in `machineryToolEntries` at order 72 (`machinery.ts:1982`, `:2050`); `TOOL_BY_NAME` is a frozen index that throws on a duplicate at construction (`src/farmbench/tools/registry.ts`) | source-verified |
| One market registration | `getContractorMarketToolEntry` at order 71.9 (`machinery.ts:1947-1985`, `:2045-2047`) | source-verified |
| Phase/domain | `hire_contractor` is `domain: 'machinery'`, `phase: 'M/A/E'` (`hire-contractor.ts:203-205`); `get_contractor_market` and `get_machinery_status` are phase `'*'` | source-verified |
| Availability predicate | `available: externalLaborAllowed` (`hire-contractor.ts:206`) plus the registry gate `if (tool.name === 'hire_contractor' && !externalLaborAllowed(state)) return false` (`src/farmbench/tools/registry.ts:1071`) plus the dispatcher `EXTERNAL_LABOR_GATED_TOOLS` gate (`src/farmbench/runner/dispatcher.ts:1190-1210`) | source-verified |
| Provider schema admits handler args | Generated from `src/farmbench/tools/input-schema-fallbacks.json` `tools.hire_contractor`, which lists `service`, `operation`, `fieldId`/`field_id`, `acres`, `startDay`, `bookOnly`, `rateCentsPerAcre`, `headerId`, combine settings, `productId`, `rateLPerAcre`, `cropId`, seed spec keys; `REQUIRED_TOOL_ARGS.hire_contractor` (`registry.ts:516-519`) adds `anyOf` required alternatives for `service`/`operation` and `fieldId`/`field_id` through `withRequiredArgs` (`registry.ts:738-782`) | source-verified |
| Provider-visible, not a placeholder | No `placeholder`/`agentSafe: false` on the entry; `providerVisibleTools` filters only those (`registry.ts:962-970`) | source-verified |
| 8-week quote surface | `get_machinery_status` calls `contractorMarketView(state, seed, 8)` (`machinery.ts:659`); `get_contractor_market` uses `weekCount = 8` (`machinery.ts:1955-1959`) | source-verified |
| `contractorSource` discriminator | `competitorArenaSummary` returns `npc_arena` when competitors exist, else `seeded_regional_market` (`src/farmbench/engine/competitor-arena.ts:208-245`); `get_shared_market` spreads it at top level and inside `contractor` (`src/farmbench/tools/registry/foundation.ts:913-1012`, `:1239-1261`) | source-verified |
| `get_shared_market` service enum | Provider schema enum is `PUBLISHED_CONTRACTOR_SERVICES` (`foundation.ts:213-236`); handler repeats the check and returns `allowedServices` (`foundation.ts:1240-1260`) | source-verified |

## Trace

- **Tool/schema:** `hire_contractor` (machinery, M/A/E, order 72); readouts `get_machinery_status` (order 43), `get_contractor_market` (order 71.9), `get_contractor_rate` (markets, order 38), `get_shared_market`.
- **Registration/availability predicate:** single registration; `available: externalLaborAllowed` plus the registry and dispatcher external-labour gates.
- **Handler:** `hireContractorToolEntry.invoke` (`hire-contractor.ts:209`); `contractorMarketView` (`machinery.ts:448-498`).
- **Engine mutation:** none on readout; `bookContractor` (`contractor-capacity.ts:363-436`) on hire.
- **Scheduler/Night caller:** Night settlement `settleDueContractorBookings` (`coop-system.ts:1138`) from `runNightDomainPasses` (`src/farmbench/engine/labor-system.ts:550-555`).
- **Persisted state/invariants:** `scheduled[]` `contractor_booking` validated by `assertScheduledItems` (`src/farmbench/engine/state/invariants-extra.ts:757-778`); `CONTRACTOR_SERVICE_IDS` is the accepted product set.
- **Observation:** `contractor` slice with quotes/bookings/score (`src/farmbench/engine/observe-views.ts:5429-5820`); `allowExternalLabor` (`src/farmbench/engine/observe.ts:4376`).
- **Ledger/NAV settlement:** locked booking is a NAV payable from hire time (`src/farmbench/engine/scoring.ts:1565-1575`).
- **Exact source symbols:** `CONTRACTOR_SERVICE_IDS`, `CONTRACTOR_SERVICE_LABELS`, `BASE_RATE_CENTS`, `PEAK_WEEK`, `SEASON_SPREAD_WEEKS`, `BASE_POOL_CREW_DAYS`, `hireContractorToolEntry`, `getContractorMarketToolEntry`, `PUBLISHED_CONTRACTOR_SERVICES`.
- **Evidence class:** source-verified.

## Assessment

Pass. The service is exposed exactly once with a complete generated schema and the correct phase/domain/availability gate. The only drift is cosmetic: `CONTRACTOR_SERVICE_LABELS` is declared twice (CCH-L3), and the readout tools stay visible when external labour is disabled (informational, not a booking path).
