# Stage 01 — Identity, service ID and discovery

**Verdict: Fully functional (source-verified).**
The `till` service is defined once, exposed once, and discoverable through the
published contractor-market and machinery-status reads. No duplicate or shadow
registration was found.

## Evidence matrix

| Requirement | Public tool / action & schema | Registration / availability predicate | Handler | Engine mutation | Scheduler / Night caller | Persisted state & invariant | Observation / alert | Ledger / NAV | Source symbol | Class |
|---|---|---|---|---|---|---|---|---|---|---|
| Service id is exactly `till` | `hire_contractor` `service`; enum in shared-market schema | `CONTRACTOR_SERVICE_IDS`, `CONTRACTOR_SERVICES` | `hireContractorToolEntry` | — | — | — | `contractor.quotes.till` | — | `src/farmbench/engine/contractor-capacity.ts#ContractorService`, `#CONTRACTOR_SERVICE_IDS` | source-verified |
| Display name "Custom tillage" | `get_contractor_market` `label` | `CONTRACTOR_SERVICE_LABELS` | `getContractorMarketToolEntry` | — | — | — | `label` field | — | `src/farmbench/engine/contractor-capacity.ts#CONTRACTOR_SERVICE_LABELS` | source-verified |
| 2500¢ base, peak week 5, spread 3, pool 30 | quotes | `BASE_RATE_CENTS.till = 2500`, `PEAK_WEEK.till = 5`, `SEASON_SPREAD_WEEKS = 3`, `BASE_POOL_CREW_DAYS.till = 30` | — | `contractorPoolCrewDays`, `contractorBookedShare` | — | seeded, no stored state | quote rows | — | same symbols | source-verified |
| Operation `till` | `hire_contractor` service `till` | `CONTRACTOR_SERVICE_FOR_OPERATION.till = 'till'`, `CONTRACTOR_SERVICE_ENABLING_TOOL.till = 'hire_contractor'` | `hire_contractor` | `applyFieldOperationCompletion` (operation `till`) | `settleDueContractorBookings` | — | refusal notice | `contractor_expense` | `src/farmbench/engine/contractor-capacity.ts#CONTRACTOR_SERVICE_FOR_OPERATION`, `#CONTRACTOR_SERVICE_ENABLING_TOOL` | source-verified |
| Exactly one registration | `hire_contractor` | `machineryToolEntries` (order 72) | one `hireContractorToolEntry` | — | — | — | — | — | `src/farmbench/tools/registry/machinery/hire-contractor.ts#hireContractorToolEntry` | source-verified |
| Separate market read | `get_contractor_market` | order 71.9, phase `*`, no availability predicate | `getContractorMarketToolEntry` → `contractorMarketView(state, seed, 8)` | read-only | — | — | `quotes[].weeks` (8) | — | `src/farmbench/tools/registry/machinery.ts#getContractorMarketToolEntry` | source-verified |
| 8-week machinery-status quotes | `get_machinery_status` | `get_machinery_status`, phase `*` | `contractorMarketView(state, seed, 8)` | read-only | — | — | `contractor.quotes[]` each with 8 `weeks` | — | `src/farmbench/tools/registry/machinery.ts#contractorMarketView` | source-verified |
| Shared-market capacity and source label | `get_shared_market` | `foundation.ts#sharedMarketReport`; `contractorSource` `npc_arena` or `seeded_regional_market` | read-only | — | — | — | `contractor.contractorSource`, `contractorCapacity[]` | — | `src/farmbench/tools/registry/foundation.ts#sharedMarketReport` | source-verified |
| `hire_contractor` hidden when external labour disallowed | — | `available: externalLaborAllowed`; `availableToolsForState` filters; dispatcher `EXTERNAL_LABOR_GATED_TOOLS` | — | — | — | `runConfig.allowExternalLabor` | `allowExternalLabor` in observation | — | `src/farmbench/tools/registry.ts#availableToolsForState`, `src/farmbench/runner/dispatcher.ts` | source-verified |
| Required alternatives admitted | exported input schema | `REQUIRED_TOOL_ARGS.hire_contractor` = `[service, operation]`, `[fieldId, field_id]`; all handler keys in `input-schema-fallbacks.json` | handler reads `service`/`operation`, `fieldId`/`field_id`, `bookOnly`, `startDay`, `endDay`, `boundaryId`, `grade`, `cancellationPct`, `rateCentsPerAcre`/`rate`, `acres`, `cropId`, `seedUnits`, `seedUnit`, `seedLotId` | — | — | — | — | — | `src/farmbench/tools/registry.ts#exportToolSchemas` | source-verified |
| `till` distinct from `tiling` | separate `service` values and branches | both in `CONTRACTOR_SERVICE_IDS` | `hire_contractor`: `service === 'till'` applies tillage conflict/trafficability; `service === 'tiling'` calls `contractorTileInstallEffect` and debits `structures` | `till` → `applyFieldOperationCompletion`; `tiling` → `installTile` | — | — | `effect` is `tilled` vs `tile_installed` | `contractor_expense` vs `structures` | `src/farmbench/tools/registry/machinery/hire-contractor.ts#hireContractorToolEntry`, `src/farmbench/engine/coop-system.ts#contractorTileInstallEffect` | source-verified |

## Trace

1. **Registry → provider surface.** `hireContractorToolEntry` is the only tool
   definition named `hire_contractor`; `getContractorMarketToolEntry` is the only
   `get_contractor_market`. `exportToolSchemas()` maps `providerVisibleTools()`, so
   both are provider-visible with closed schemas. `TOOL_ARG_ALIASES` and the
   generated fallback table admit both camel and snake forms, and the required
   alternatives are attached by `withRequiredArgs` via `REQUIRED_TOOL_ARGS`.
2. **Availability.** `hire_contractor` declares `available: externalLaborAllowed`,
   is phase `M/A/E`, and is also filtered by name in `availableToolsForState`.
   The dispatcher independently rejects it with `EXTERNAL_LABOR_DISABLED` when the
   run config disables outside labour. `cancel_contractor_booking` is likewise in
   `EXTERNAL_LABOR_GATED_TOOLS`.
3. **Discovery.** `get_machinery_status` and `get_contractor_market` share one
   `contractorMarketView` helper (8 weeks, all nine services, `till` included).
   `get_shared_market` publishes `contractorSource` and a per-service `till`
   fingerprint quote. `CONTRACTOR_SERVICES` in `machinery.ts` matches
   `CONTRACTOR_SERVICE_IDS` exactly, including `till`.
4. **Distinctness.** `tiling` installs drainage via `contractorTileInstallEffect`
   and debits the `structures` account, whereas `till` runs the field work path,
   debits `contractor_expense`, and never installs tile (also asserted by the
   existing CT-04 regression). `till` is also distinct from `plant`, `drill`,
   `combine_harvest`, `spraying`, `hauling`, `baling` and `trucking`.

## Findings

- **F-06 (Medium, tied to this stage):** `get_shared_market`'s contractor capacity
  block computes this farm's booked crew-days differently from
  `get_contractor_market` / `get_machinery_status`, so the same week can disagree
  between the two read surfaces.
- **F-07 (Low):** the prompt describes a 9-week-ahead scan via
  `nextWeekWithCapacity`; current code, docs and tests implement an 8-week horizon
  and `bookContractor` uses `nextWeekWithCapacityFor` over 8 candidate weeks.
