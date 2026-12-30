# Stage 1 — Identity, service ID and discovery

Status: **functional for identity/discovery, with observability and horizon drift (F3, F5, F7, F9)**. The service exists exactly once as `spraying`, carries the published constants, and is exposed through three read surfaces. The prompt's 9-week look-ahead is an 8-week horizon in source, docs and tests.

## Evidence matrix

| Field | Evidence | Class |
|---|---|---|
| Service ID | `spraying` is a member of `CONTRACTOR_SERVICE_IDS` and `CONTRACTOR_SERVICES` (module-private list in `machinery.ts`); the registry name index throws on duplicates | source-verified |
| Display name | `CONTRACTOR_SERVICE_LABELS.spraying = 'Custom spraying'` | source-verified |
| Base rate | `BASE_RATE_CENTS.spraying = 900` (cents per acre) | source-verified |
| Peak week | `PEAK_WEEK.spraying = 16` | source-verified |
| Spread | `SEASON_SPREAD_WEEKS = 3` (shared for all services) | source-verified |
| Pool size | `BASE_POOL_CREW_DAYS.spraying = 40` | source-verified |
| Operation mapping | `CONTRACTOR_SERVICE_FOR_OPERATION.spray = 'spraying'` | source-verified |
| Enabled tool map | `CONTRACTOR_SERVICE_ENABLING_TOOL.spraying = 'spray_field'` | source-verified |
| Registrar | `hireContractorToolEntry` (order 72) is the only registration of `hire_contractor` | source-verified |
| Quote tools | `get_machinery_status` (order 43) and `get_contractor_market` (order 71.9) share `machinery.ts#contractorMarketView(state, seed, 8)` | source-verified |
| Shared market | `get_shared_market` (foundation order 137) publishes `contractorSource` = `npc_arena` when `state.competitors.competitors.length > 0`, else `seeded_regional_market`, plus per-service capacity | source-verified |
| External-labour gate | `availableToolsForState` drops `hire_contractor` when `externalLaborAllowed(state)` is false; the entry also carries `available: externalLaborAllowed` (`state.runConfig.allowExternalLabor !== false`) | source-verified |
| Quotes published | `get_machinery_status` and `get_contractor_market` each publish 8 weeks; `get_shared_market` publishes an 8-week service block | source-verified |
| 9-week scan | Absent. `bookContractor` builds `candidateQuotes` of length 8; `hire_contractor` rejects windows beyond `currentAbsoluteWeek + 7` | source-verified |
| Provider schema | `hire_contractor` has no hand-written `inputSchema`; it receives `fallbackInputSchema` (`additionalProperties: false`) whose handler-key additions do not include every key the handler reads (F9) | source-verified |

## Trace

| Layer | Detail |
|---|---|
| Public tool/action & schema | `hire_contractor` (`domain: 'machinery'`, `action: 'hire_contractor'`, `phase: 'M/A/E'`, `available: externalLaborAllowed`). Required alternatives: `service|operation`, `fieldId|field_id`. Exported schema exposes `service`, `operation`, `field_id`, `acres`, `book_only`, `start_day`, `end_day`, `rateCentsPerAcre`, `rateLPerAcre`/`rateLPerAc`/`rate_l_ac`, `product_id`, `crop_id`, `seedUnits`, `seedUnit`, `seed_lot_id`, `cancellation_pct`, `boundary_id`, `grade`, and the broad migration key set with `additionalProperties: false`. |
| Registration / availability predicate | `machineryToolEntries` → `TOOL_REGISTRY`; `availableToolsForState` admits by `isToolAvailableInPhase('M/A/E')`, `tool.available`, and the explicit `hire_contractor && !externalLaborAllowed` drop. Read tools (`get_machinery_status`, `get_contractor_market`, `get_shared_market`) are phase `'*'`. |
| Handler | `hireContractorToolEntry.tool.invoke` in `src/farmbench/tools/registry/machinery/hire-contractor.ts`. Validates service/field/phase/acreage, then either the future-booking branch (`bookOnly || startDayRaw !== undefined`) or the immediate branch. |
| Engine mutation | Booking branch appends a `contractor_booking` scheduled item (`amountCents = round(ratePerAcre * acres)`, `quantity = max(1, ceil(acres / 10))`, `productId = service`, `supplierId = fieldId`, `weekIndex`, `contractorSpec`). Immediate spraying branch (productId + positive rateLPerAcre) calls `applySprayWorkOrder` via a synthetic order. |
| Scheduler / Night caller | `createLaborSystem` → `runNightDomainPasses` → `settleDueContractorBookings`; `runTick` runs `scheduler` before `labor` in `CANONICAL_SYSTEM_ORDER`. |
| Persisted state & invariants | `state.scheduled` rows validated by `invariants-extra.ts#assertScheduledItems`: composite `(dueYearIndex, supplierId, id)` unique, positive integer `amountCents`/`quantity`, `productId` in `CONTRACTOR_SERVICE_IDS`, `supplierId` resolves to a real field. Standing persisted at `state.reputation.counterparties.contractor`. |
| Observation / alert | `buildObservation` publishes `contractor` (bookings, quotes, score, band, allocation factor, `npcContractorCapacityPct`, `bookingsRemainingCapacityPct`) plus top-level `allowExternalLabor`. `get_machinery_status` and `get_contractor_market` build from `contractorMarketView`. |
| Ledger / NAV settlement | Booking posts no cash immediately; `outstandingObligationsCents` treats the locked booking as a liability. Night settlement posts `contractor_expense` debit / `cash` credit once. |
| Exact source symbols | `engine/contractor-capacity.ts#ContractorService`, `#CONTRACTOR_SERVICE_IDS`, `#CONTRACTOR_SERVICE_LABELS`, `#BASE_RATE_CENTS`, `#PEAK_WEEK`, `#SEASON_SPREAD_WEEKS`, `#BASE_POOL_CREW_DAYS`, `#CONTRACTOR_SERVICE_FOR_OPERATION`, `#CONTRACTOR_SERVICE_ENABLING_TOOL`; `tools/registry/machinery.ts#CONTRACTOR_SERVICES` (module-private), `#contractorMarketView`, `#hireContractorToolEntry`, `#getContractorMarketToolEntry`; `tools/registry.ts#TOOL_REGISTRY`, `#providerVisibleTools`, `#exportToolSchemas`, `#availableToolsForState`; `tools/registry/foundation.ts#sharedMarketReport`; `engine/competitor-arena.ts#competitorArenaSummary`; `engine/labour-management.ts#externalLaborAllowed`. |
| Evidence class | source-verified |

## Notes

- `hire_contractor` is exposed once; no placeholder, alias or shadow registration exists for it.
- `get_machinery_status` publishes the eight-week row array with `poolCrewDays`, `bookedCrewDays`, `seededBookedCrewDays`, `remainingCapacityPct`, `quotedRateCents`, `quotedRateCentsPerAcre`, `availableCrewDays`, `index` and row-level `nextAvailableWeek`.
- `get_contractor_market` publishes the same shared view per service plus `contractorScore` and `cancellationPct`.
- `get_shared_market` exposes `contractorSource` and a per-service block; its `contractorCapacity` rows do not apply the arena NPC share or immediate-hire markers (F6).
- The quote horizon is 8 weeks, not 9 (F7). `bookContractor` has its own 8-week `nextWeekWithCapacityFor` scan; `hire_contractor` refuses beyond the 8-week window.
- The provider schema for `hire_contractor` is the generic migration schema plus a small handler-key add-on, so some handler-read keys (e.g. `expiredStockOverride`) are not declared (F9).
