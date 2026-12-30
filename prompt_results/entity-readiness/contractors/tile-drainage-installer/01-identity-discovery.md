# 01 — Identity, service ID and discovery

**Stage verdict: Fully functional** (service is discoverable and unambiguous; the nine-week horizon discrepancy is tracked as F-02 and belongs to stages 03/04/11).

## Evidence matrix

| Gate | Result | Evidence class |
|---|---|---|
| Service id `tiling` in `CONTRACTOR_SERVICE_IDS` / `ContractorService` | Present; `CONTRACTOR_SERVICE_LABELS.tiling = 'Tile drainage installation'` | source-verified |
| `BASE_RATE_CENTS.tiling = 12000` | Verified | source-verified |
| `PEAK_WEEK.tiling = 38`, `SEASON_SPREAD_WEEKS = 3` | Verified (spread is global) | source-verified |
| `BASE_POOL_CREW_DAYS.tiling = 12` | Verified | source-verified |
| Operation mapping `tiling → till` | `contractorBookingWorkOrder` maps `tiling` to `till`; immediate `opMap.tiling = 'till'` | source-verified |
| Exactly one registry entry for `hire_contractor` and `get_contractor_market` | `TOOL_REGISTRY` has one each; `TOOL_BY_NAME` throws on duplicates | source-verified |
| `hireContractorToolEntry` and `getContractorMarketToolEntry` exported | Both exported from `registry/machinery.ts` and re-exported from `registry.ts` | source-verified |
| Provider-visible schema | `hire_contractor` phase `M/A/E`, `additionalProperties: false`, 413 generated properties; contains `service`, `operation`, `field_id`, `acres`, `book_only`, `start_day`, `end_day`, `boundary_id`, `grade`, `cancellation_pct`, `rateCentsPerAcre`, `rate`, `crop_id`, `seedUnits`, `seedUnit`, `seed_lot_id`, `product_id`, `rate_l_ac`, `lot_id`, `bushels`, `dest`; `allOf` requires one of `service`/`operation` and one of `fieldId`/`field_id` (provider canonical form keeps `field_id`) | source-verified (registry projection) |
| `hire_contractor` hidden when `externalLaborAllowed(state)` is false | `tool.available = externalLaborAllowed` plus an explicit filter in `availableToolsForState` | source-verified |
| `get_machinery_status` publishes quote surface | `contractorMarketView(state, seed, 8)` → `contractor.quotes` rows for all 9 services including `tiling`, each week with `poolCrewDays`, `bookedCrewDays`, `seededBookedCrewDays`, `remainingCapacityPct`, `availableCrewDays`, `quotedRateCents`, `quotedRateCentsPerAcre`, `index` | source-verified |
| `get_contractor_market` publishes quote surface | Returns `firstWeek`, `weekCount` (currently 8), `quotes` for all services (each with `weeks`, `nextWeekWithCapacity`), `contractorScore`, `cancellationPct`; `contractorMarketView` is the same implementation as status | source-verified |
| `get_shared_market` exposes capacity with `contractorSource` | `PUBLISHED_CONTRACTOR_SERVICES` includes `tiling`; `contractorSource` is `npc_arena` when `competitors.competitors.length > 0`, else `seeded_regional_market`; `contractorCapacity` rows include `tiling` | source-verified |
| Related tools discoverable | `install_tile`, `get_drainage_status`, `repair_tile`, `manage_water_ops` (outlet), `get_contractor_rate`, `cancel_contractor_booking` registered | source-verified |

## End-to-end trace

- **Tool/action + schema:** `hire_contractor` (domain `machinery`, action `hire_contractor`, phase `M/A/E`), `get_contractor_market` (action `get_contractor_market`, phase `*`), `get_machinery_status` (action `status`, phase `*`), `get_shared_market` (phase `*`). The `get_shared_market` schema bounds `service`/`contractorService`/`contractor_service` to the `PUBLISHED_CONTRACTOR_SERVICES` enum, which contains `tiling`.
- **Registration and availability:** `machineryToolEntries` registers `hire_contractor` at order 72; `availableToolsForState` applies phase, `tool.available`, and the external-labour gate (`src/farmbench/engine/labour-management.ts#externalLaborAllowed`). `get_contractor_market` has no availability gate.
- **Handler:** `src/farmbench/tools/registry/machinery/hire-contractor.ts#hireContractorToolEntry.invoke`; `get_contractor_market` and `get_machinery_status` both delegate to `contractorMarketView` in `src/farmbench/tools/registry/machinery.ts`.
- **Engine mutation:** only on the hire/settlement path (see 02); discovery reads are pure.
- **Scheduler/Night caller:** `settleDueContractorBookings` is called from `src/farmbench/engine/labor-system.ts#runNightDomainPasses`.
- **Persisted state and invariants:** discovery relies on `state.clock`, `state.fields`, `state.scheduled`, `state.reputation.counterparties['contractor']`, `state.competitors`, and `state.contractorCapacityPct`; `assertStateInvariants` validates `contractor_booking` rows (`assertScheduledItems`).
- **Observation/alert:** `buildObservation` projects `contractor.quotes.tiling` (week array with `remainingCapacityPct`, `availableCrewDays`, `quotedRateCents`, `peakWeek`, `nextAvailableWeek`, `nextAction: 'hire_contractor'`) and `contractor.bookings` (`service: 'tiling'`, field, week, crew, locked cost, penalty, standing fields).
- **Ledger/NAV:** discovery tools post nothing.
- **Exact symbols:** `CONTRACTOR_SERVICE_IDS`, `CONTRACTOR_SERVICE_LABELS`, `BASE_RATE_CENTS`, `PEAK_WEEK`, `SEASON_SPREAD_WEEKS`, `BASE_POOL_CREW_DAYS`, `CONTRACTOR_SERVICE_ENABLING_TOOL`, `contractorWeekQuote`, `contractorMarketView`, `hireContractorToolEntry`, `getContractorMarketToolEntry`, `PUBLISHED_CONTRACTOR_SERVICES`, `externalLaborAllowed`, `availableToolsForState`.

## Notes / gaps

- **F-02:** the quote/booking horizon is **eight weeks** (`weekCount = 8`, `contractorMarketView(state, seed, 8)`), while the prompt and the committed acceptance regression expect a **nine-week** scan (`weekCount === 9`, `weeks.length === 9`). See [04-booking-capacity.md](04-booking-capacity.md).
- No explicit `bookedShare` field is published; agents can derive it from `bookedCrewDays / poolCrewDays` (both published). This is a naming gap, not hidden state.
- `CONTRACTOR_SERVICES` in `src/farmbench/tools/registry/machinery.ts` is a private duplicate of the canonical service list (see F-10).
