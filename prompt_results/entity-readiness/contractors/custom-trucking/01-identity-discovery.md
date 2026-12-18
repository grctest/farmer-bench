# Stage 1 — Identity, service ID and discovery

Audit record: seed `farmbench-audit-trucking-2026` · ruleset `realism_v1` · opening `standard` · horizon 365 days / 1,460 ticks · runtime not re-probed.

Stage question: is `trucking` exactly one published service with the documented constants, one registry entry, a complete provider schema, and an honest discovery story distinct from `hauling` and elevator delivery?

**Stage result: Pass with Low findings.** The identity and constants are exactly as intended and the tool is exposed once. Two Low drifts are recorded: duplicated service authorities (TRK-L1) and a dropped service from the shared-market enum (TRK-L1).

## Evidence matrix

| Claim | Evidence class | Source symbol | Verdict |
|---|---|---|---|
| Service id is exactly `trucking` in the closed union and id list | source-verified | `src/farmbench/engine/contractor-capacity.ts#ContractorService`, `#CONTRACTOR_SERVICE_IDS` (lines 15-37) | Pass |
| Display name is `Custom trucking` | source-verified | `contractor-capacity.ts#CONTRACTOR_SERVICE_LABELS` (line 48); duplicated at `tools/registry/machinery.ts#CONTRACTOR_SERVICE_LABELS` (line 421) | Pass (duplicate authority) |
| Base rate is 900c/acre | source-verified | `contractor-capacity.ts#BASE_RATE_CENTS.trucking` (line 86) | Pass |
| Peak week is 31 and spread is 3 weeks | source-verified | `contractor-capacity.ts#PEAK_WEEK.trucking` (line 100), `#SEASON_SPREAD_WEEKS` (line 107) | Pass |
| Base pool is 50 crew-days | source-verified | `contractor-capacity.ts#BASE_POOL_CREW_DAYS.trucking` (line 116) | Pass |
| Operation is `haul` | source-verified | `tools/registry/machinery/hire-contractor.ts#hireContractorToolEntry` opMap (line 795); `engine/coop-system.ts#contractorBookingWorkOrder` (lines 862-871) | Pass |
| Next enabling tool is `haul_load` | source-verified | `contractor-capacity.ts#CONTRACTOR_SERVICE_ENABLING_TOOL.trucking` (line 66) | Pass |
| `hire_contractor` is registered exactly once, order 72, phase M/A/E | source-verified | `hire-contractor.ts#hireContractorToolEntry` (lines 199-208); `machinery.ts#machineryToolEntries` (line 1982); `registry.ts#TOOL_BY_NAME` throws on duplicates (lines 908-917) | Pass |
| `get_contractor_market` is registered exactly once, order 71.9, phase `*` | source-verified | `machinery.ts` (lines 1946-1980, 2045-2047) | Pass |
| `get_machinery_status` publishes 8 weeks of contractor quotes | source-verified | `machinery.ts#machineryToolEntries` (lines 638-665): `contractorMarketView(state, seed, 8)` | Pass |
| `get_shared_market` exposes capacity and `contractorSource` `npc_arena`/`seeded_regional_market` | source-verified | `tools/registry/foundation.ts#sharedMarketReport` (lines 928-931, 963-1011); `engine/competitor-arena.ts#competitorArenaSummary` (lines 236-251) | Pass |
| `hire_contractor` is hidden when external labour is disallowed | source-verified | `hire-contractor.ts` `available: externalLaborAllowed` (line 206); `tools/registry.ts#availableToolsForState` (line 1071); `runner/dispatcher.ts` `EXTERNAL_LABOR_GATED_TOOLS` gate (lines 1194-1207) | Pass |
| `trucking` is not aliased to `hauling` | source-verified | Distinct ids, labels, rates (900 vs 700) and pools (50 vs 60) in `contractor-capacity.ts` (lines 27-37, 40-52, 80-90, 110-120) | Pass, with shared plumbing |
| The shared-market `service` enum covers every hireable service | source-verified | `tools/registry/advanced-systems.ts#PUBLISHED_CONTRACTOR_SERVICES` (lines 179-187) omits `baling` and `drill`, while `foundation.ts#sharedMarketReport` defaults to `drill` | Fail (TRK-L1) |
| One service-list authority | source-verified | `tools/registry/machinery.ts#CONTRACTOR_SERVICES` (lines 401-411) and labels (415-425) duplicate `contractor-capacity.ts` | Fail (TRK-L1) |

## Full trace

- **Public tool/action and schema.** `hire_contractor` (`machinery` domain, action `hire_contractor`, phase `M/A/E`); `get_contractor_market` (phase `*`); `get_machinery_status` (phase `*`); `get_shared_market` (`competitors` domain, phase `*`, hand-written schema with `service`/`contractor_service`/`contractorService` enums); `cancel_contractor_booking` (phase `M/A/E`). The generated `hire_contractor` provider schema comes from `fallbackArgKeysFor('hire_contractor')` (`tools/input-schema-fallbacks.ts` lines 1399-1420) over `src/farmbench/tools/input-schema-fallbacks.json` (`tools.hire_contractor` includes `service`, `operation`, `fieldId`/`field_id`, `acres`, `bookOnly`/`book_only`, `startDay`/`start_day`, `endDay`/`end_day`, `boundaryId`/`boundary_id`, `grade`, `cancellationPct`/`cancellation_pct`, `rateCentsPerAcre`, `lotId`/`lot_id`, `bushels`, `dest`/`destination`, `machine_id`, `operator_id`, plus the contractor handler keys `cropId`, `rateLPerAcre`, `seedUnits`, `seedUnit`, `seedLotId`).
- **Registration and availability predicate.** One `machineryToolEntries` entry each (`machinery.ts` lines 638, 1949, 1986; `hireContractorToolEntry` spread at 1982). `availableToolsForState` gates `hire_contractor` on `externalLaborAllowed` twice (entry predicate and registry special case). `get_contractor_market`, `get_machinery_status` and `get_shared_market` are reads with no labour predicate; `cancel_contractor_booking` has no availability predicate but is dispatcher-gated.
- **Handler.** `hireContractorToolEntry.tool.invoke` (`hire-contractor.ts` lines 209-1316); `get_contractor_market` handler (lines 1955-1979); `get_machinery_status` handler (lines 644-...).
- **Engine mutation.** Identity constants only: `CONTRACTOR_SERVICE_IDS`, `BASE_RATE_CENTS`, `PEAK_WEEK`, `SEASON_SPREAD_WEEKS`, `BASE_POOL_CREW_DAYS` are consumed by `contractorPoolCrewDays`, `contractorBookedShare` and `contractorBaseRateCents`. Service selection for the hire is the local `validServices` array (lines 229-239) and `CONTRACTOR_SERVICES` (401-411).
- **Scheduler/Night caller.** None for identity. The hire's operation mapping feeds the synthetic completed order (immediate path) and `contractorBookingWorkOrder` (Night path).
- **Persisted state and invariants.** No identity state. Bookings persist `productId: 'trucking'`; `assertScheduledItems` accepts it through `CONTRACTOR_SERVICE_IDS` (`state/invariants-extra.ts` lines 755-775).
- **Observation/alert.** `get_machinery_status` quotes include every service in `CONTRACTOR_SERVICES`, trucking included; `buildObservationTail` publishes a trucking quote with `peakWeek: 31` (`engine/observe-views.ts` lines 5731-5735, 5800-5807); `get_shared_market` accepts `trucking` through `PUBLISHED_CONTRACTOR_SERVICES`.
- **Ledger/NAV settlement.** None at identity level.
- **Exact source symbols.** `ContractorService`, `CONTRACTOR_SERVICE_IDS`, `CONTRACTOR_SERVICE_LABELS`, `CONTRACTOR_SERVICE_ENABLING_TOOL`, `BASE_RATE_CENTS`, `PEAK_WEEK`, `SEASON_SPREAD_WEEKS`, `BASE_POOL_CREW_DAYS`, `hireContractorToolEntry`, `getContractorMarketToolEntry`, `machineryToolEntries`, `sharedMarketReport`, `competitorArenaSummary`.
- **Evidence class.** source-verified (all rows). No runtime probe.

## Stage findings

- **TRK-L1 (Low)** — duplicated service authorities and a shared-market enum that omits `baling`/`drill` (see [findings-and-fixes.md](findings-and-fixes.md#trk-l1)).

## Stage verdict

Identity, constants and single registration are correct; discovery is correct for `trucking` on every live surface. The duplicated lists are a drift risk, not a live trucking defect.
