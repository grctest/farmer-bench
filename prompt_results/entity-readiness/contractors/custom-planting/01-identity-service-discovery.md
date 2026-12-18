# Stage 1 - Identity, service ID and discovery

**Gate:** exactly one registry entry; correct phase/domain; provider-visible; exported schema admits every handler action, argument, alias and required alternative; no placeholder or shadow registration.

**Basis:** seed `farmbench`, ruleset `realism_v1`, canonical `standard` opening, 365 days / 1,460 ticks. Source-only; runtime not re-probed.

## Evidence matrix

| # | Claim | Evidence (current source) | Class |
|---|---|---|---|
| 1.1 | The service id is exactly `plant` and is published once in the capacity model | `CONTRACTOR_SERVICE_IDS` includes `'plant'` (`src/farmbench/engine/contractor-capacity.ts:27-37`); `ContractorService` union includes it (14-24) | source-verified |
| 1.2 | Display name is carried for discovery | `CONTRACTOR_SERVICE_LABELS['plant'] = 'Custom planting'` (`contractor-capacity.ts:40-52`); re-exported again in `src/farmbench/tools/registry/machinery.ts:415-425` | source-verified |
| 1.3 | Base rate is 3,200 c/acre | `BASE_RATE_CENTS.plant = 3200` (`contractor-capacity.ts:80-90`) | source-verified |
| 1.4 | Peak week is 6 and spread is 3 weeks | `PEAK_WEEK.plant = 6` (`contractor-capacity.ts:94-104`); `SEASON_SPREAD_WEEKS = 3` (107) | source-verified |
| 1.5 | Base weekly pool is 30 crew-days × 0.85-1.15 | `BASE_POOL_CREW_DAYS.plant = 30` (`contractor-capacity.ts:110-120`); `contractorPoolCrewDays` returns `max(1, round(base*(0.85+0.3*draw)))` (142-163) | source-verified |
| 1.6 | The enabling operation is the plant path, distinct from `drill` | `CONTRACTOR_SERVICE_ENABLING_TOOL.plant = 'plant_field'`, `.drill = 'plant_field'` (`contractor-capacity.ts:58-70`) but `plant` and `drill` are separate service ids, separate pool entries (30 vs 20) and separate peak rows | source-verified |
| 1.7 | One booking entry, one market entry; both provider-visible | `hire_contractor` (`src/farmbench/tools/registry/machinery/hire-contractor.ts:199-1319`, order 72), `get_contractor_market` (`machinery.ts:1946-1980`, order 71.9), `cancel_contractor_booking` (1983-2037, order 72.5); all in `machineryToolEntries`; `TOOL_BY_NAME` throws on a duplicate (`src/farmbench/tools/registry.ts:907-917`) | source-verified |
| 1.8 | Phase/domain are correct | `hire_contractor` phase `M/A/E`, domain `machinery`; `get_contractor_market` and `get_machinery_status` phase `'*'` | source-verified |
| 1.9 | External-labour gate hides the tool | `available: externalLaborAllowed` on the entry (`hire-contractor.ts:206`) and the explicit registry filter (`registry.ts:1071-1073`); `externalLaborAllowed` is `runConfig.allowExternalLabor !== false` (`src/farmbench/engine/labour-management.ts:148-150`), and a disallowed call is also rejected by the dispatcher with `EXTERNAL_LABOR_DISABLED` (`src/farmbench/runner/dispatcher.ts:1190-1207`) | source-verified |
| 1.10 | `get_machinery_status` publishes 8 weeks of quotes | `contractorMarketView(state, seed, 8)` (`machinery.ts:659-670`); each row carries `poolCrewDays`, `bookedCrewDays`, `remainingCapacityPct`, `baseRateCents`, `quotedRateCents`, `index`, `availableCrewDays` and `nextAvailableWeek` (`machinery.ts:448-498`) | source-verified |
| 1.11 | `get_shared_market` exposes `contractorSource` of `npc_arena` or `seeded_regional_market` | `competitorArenaSummary` (`src/farmbench/engine/competitor-arena.ts:200-263`, discriminator at 239-240); `sharedMarketReport` re-derives the same value (`src/farmbench/tools/registry/foundation.ts:928-931, 1007-1010`) | source-verified |
| 1.12 | The provider schema admits the handler's required arguments | `hire_contractor` has no hand-written schema, so `withRequiredArgs` projects `REQUIRED_TOOL_ARGS.hire_contractor` (`service`/`operation`, `fieldId`/`field_id`) plus `fallbackArgKeysFor`, which carries `startDay`, `endDay`, `acres`, `rate`, `productId`, crop/seed keys (`src/farmbench/tools/registry.ts:516-519, 738-786`; `src/farmbench/tools/input-schema-fallbacks.ts:1377-1397`) | source-verified |
| 1.13 | Schema gaps on the same handler | `bookOnly`/`book_only`, `boundaryId`/`boundary_id`, `grade` and `cancellationPct` are read by the handler but are absent from `fallbackArgKeysFor('hire_contractor')`/`REQUIRED_TOOL_ARGS`, so a provider cannot express them (only `startDay` reaches the same booking branch) | source-verified (finding CP-17) |
| 1.14 | No placeholder or shadow registration | `hire_contractor` is not in `PLACEHOLDER_TOOL_NAMES`; no alias entry resolves to it; `get_contractor_market` is a distinct tool from `get_machinery_status`, both fed by the shared `contractorMarketView` | source-verified |

## Full trace

- **Public tool / action / schema:** `hire_contractor` (`action: hire_contractor`), generated closed schema from `withRequiredArgs` + `fallbackArgKeysFor`; `get_contractor_market` (read), `get_machinery_status` (read), `get_shared_market` (read, `service` enum bounded by `PUBLISHED_CONTRACTOR_SERVICES` in `src/farmbench/tools/registry/advanced-systems.ts:179-187`).
- **Registration / availability:** `machineryToolEntries` (`machinery.ts:634-2042`); `hire_contractor.available = externalLaborAllowed`; no prerequisite domain; `plant_field` (`src/farmbench/tools/registry/field-work.ts:288-365`) is phase `'*'` with no `available` predicate.
- **Handler:** `hireContractorToolEntry.invoke` (`hire-contractor.ts:209-1317`); `contractorMarketView` (`machinery.ts:448-498`); `sharedMarketReport` (`foundation.ts:915-1012`).
- **Engine mutation:** booking appends one `contractor_booking` to `state.scheduled` (`hire-contractor.ts:641-678`); no field effect at hire.
- **Scheduler / Night caller:** `settleDueContractorBookings` is called inside `runNightDomainPasses` (`src/farmbench/engine/labor-system.ts:520-558`, call at 550-555), which runs for owner-only farms too (623-643).
- **Persisted state / invariants:** `ScheduledItemState` (`src/farmbench/engine/state/record-state.ts:64-119`); `assertScheduledItems` requires a positive integer amount and quantity, a known service and a real field (`src/farmbench/engine/state/invariants-extra.ts:753-775`); unique scheduled/notice ids (`invariants.ts:1394-1401`).
- **Observation / alert:** `contractor` block in `buildObservation` (`src/farmbench/engine/observe.ts:3266-3335`, assembled through `observe-views.ts:5429-5820`); plant booking deadline alert names `plant_field` (`observe-alerts.ts:2943-2975`).
- **Ledger / NAV settlement:** locked cost becomes a NAV liability from hire time (`src/farmbench/engine/scoring.ts:1554-1585`) and is posted at Night (stage 9).
- **Exact source symbols:** `ContractorService`, `CONTRACTOR_SERVICE_IDS`, `CONTRACTOR_SERVICE_LABELS`, `BASE_RATE_CENTS`, `PEAK_WEEK`, `SEASON_SPREAD_WEEKS`, `BASE_POOL_CREW_DAYS`, `hireContractorToolEntry`, `getContractorMarketToolEntry`, `PUBLISHED_CONTRACTOR_SERVICES`, `competitorArenaSummary`.
- **Evidence class:** source-verified.

## Assessment

**Pass.** The service is exposed exactly once, in the right domain and phase, is provider-visible, is hidden when external labour is disallowed, and is a distinct service from `drill`. The provider schema admits the documented booking path via `startDay`; the unexpressed optional arguments are a Low schema gap (CP-17), not a registration failure. No placeholder or shadow entry exists.
