# Stage 1 — Identity, service ID and how the agent discovers it

**Verdict: Pass.** The service id is exactly `till`, it is exposed once with a complete provider schema, and it is distinct from `tiling` drainage installation.

## Evidence matrix

| # | Material claim | Evidence class | Source |
|---|---|---|---|
| 1.1 | `ContractorService` includes `'till'` and `CONTRACTOR_SERVICE_IDS` publishes it once | source-verified | `src/farmbench/engine/contractor-capacity.ts#ContractorService` (L15–24), `#CONTRACTOR_SERVICE_IDS` (L27–37) |
| 1.2 | Display name is `'Custom tillage'` | source-verified | `src/farmbench/engine/contractor-capacity.ts#CONTRACTOR_SERVICE_LABELS` (L40–52); `src/farmbench/tools/registry/machinery.ts#CONTRACTOR_SERVICE_LABELS` (L415–425) |
| 1.3 | `BASE_RATE_CENTS.till = 2500`, `PEAK_WEEK.till = 5`, `BASE_POOL_CREW_DAYS.till = 30`, `SEASON_SPREAD_WEEKS = 3` | source-verified | `src/farmbench/engine/contractor-capacity.ts` L80–120 |
| 1.4 | `CONTRACTOR_RATE_CEILING_MULTIPLE = 2.5` → ceiling 6,250¢/acre | source-verified | `src/farmbench/engine/commercial-helpers.ts#CONTRACTOR_RATE_CEILING_MULTIPLE` (L13) |
| 1.5 | `hire_contractor` is registered once, domain `machinery`, phase `M/A/E`, `available: externalLaborAllowed` | source-verified | `src/farmbench/tools/registry/machinery/hire-contractor.ts#hireContractorToolEntry` (L199–208); `src/farmbench/tools/registry/machinery.ts` (L1982, L2050) |
| 1.6 | `get_contractor_market` is registered once, phase `*`, and publishes 8 weeks for all 9 services | source-verified | `src/farmbench/tools/registry/machinery.ts#getContractorMarketToolEntry` (L1946–1980, L2045–2047) |
| 1.7 | `get_machinery_status` publishes the contractor quote for each service over the next eight weeks | source-verified | `src/farmbench/tools/registry/machinery.ts` L643 (description), `#contractorMarketView` L448–498, L659 |
| 1.8 | `get_shared_market` accepts `service`/`contractor_service`/`contractorService` bounded by `PUBLISHED_CONTRACTOR_SERVICES` (includes `till`) and publishes `contractorSource` `npc_arena` or `seeded_regional_market` | source-verified | `src/farmbench/tools/registry/foundation.ts` L213–240, `#sharedMarketReport` L915–1012; `src/farmbench/tools/registry/advanced-systems.ts#PUBLISHED_CONTRACTOR_SERVICES` L179–187 |
| 1.9 | `get_contractor_rate` (markets domain, phase `*`) publishes the week quote for any `CONTRACTOR_SERVICE_IDS` service | source-verified | `src/farmbench/tools/registry/markets.ts` L294–355 |
| 1.10 | `hire_contractor` disappears from the advertised list when external labour is disabled, and dispatch refuses it with `EXTERNAL_LABOR_DISABLED` | source-verified | `src/farmbench/tools/registry.ts#availableToolsForState` L1071–1073; `src/farmbench/runner/dispatcher.ts` L1194–1207; `src/farmbench/tools/tool-codes.ts#EXTERNAL_LABOR_GATED_TOOLS` L94–100 |
| 1.11 | `till` is distinct from `tiling`: different service ids, labels (`Custom tillage` vs `Tile drainage installation`), base rates (2,500 vs 12,000¢), and branches (`applyFieldOperationCompletion` vs `contractorTileInstallEffect`) | source-verified | `contractor-capacity.ts` L46/49, L84/87; `hire-contractor.ts` L1170–1209 |
| 1.12 | The provider schema for `hire_contractor` is generated from the observed argument surface, keeps `service`, `fieldId`, `acres`, `rate`/`rateCentsPerAcre`, `startDay`, `endDay`, `bookOnly`, `boundaryId`, `grade`, `cancellationPct`, and requires `service|operation` and `fieldId|field_id` | source-verified | `src/farmbench/tools/registry.ts#REQUIRED_TOOL_ARGS` L516–519, `#fallbackInputSchema` L434–465, `#withRequiredArgs` L737–786; `src/farmbench/tools/input-schema-fallbacks.ts#TOOL_ARG_KEYS_BY_NAME` (hire_contractor entry) and `#COMMON_TOOL_ARG_KEYS` L1199+ |
| 1.13 | When the shipped competitor catalog is loaded, `get_shared_market` labels capacity `npc_arena`; without an arena it falls back to `seeded_regional_market` | source-verified | `src/farmbench/engine/facade.ts` L200–206; `src/farmbench/engine/competitor-arena.ts#competitorArenaSummary` L200–263; `src/farmbench/catalog/data/competitors/competitors.json` exists |

## Full trace

- **Public tool/action and exact schema.** `hire_contractor` (`action: 'hire_contractor'`, `domain: 'machinery'`, `phase: 'M/A/E'`). No hand-written `inputSchema`; `fallbackInputSchema` builds a closed object (`additionalProperties: false`) from `fallbackArgKeysFor('hire_contractor')` filtered by the tool description, then `withRequiredArgs` adds the two required-alternative `allOf` groups. Aliases are canonicalized for the provider and re-expanded for validation (`aliasExpandedSchema`). Dispatch validation uses `validationSchemaFor('machinery', true)` plus the same `allOf`, so the handler-read aliases (`book_only`, `start_day`, `end_day`, `boundary_id`, `cancellation_pct`, `rateCentsPerAcre`, `crop_id`, `seed_units`, `seed_unit`, `seed_lot_id`, `rateLPerAc`, `rate_l_ac`) are admitted.
- **Registration and availability predicate.** One `hireContractorToolEntry` in `machineryToolEntries` (`order: 72`), exported once. `available: externalLaborAllowed`; `availableToolsForState` repeats the check and `dispatcher.invokeToolCore` refuses with `EXTERNAL_LABOR_DISABLED`. `externalLaborAllowed` is `state.runConfig?.allowExternalLabor !== false` (`src/farmbench/engine/labour-management.ts` L148–150).
- **Handler.** `hireContractorToolEntry.tool.invoke` in `src/farmbench/tools/registry/machinery/hire-contractor.ts`.
- **Engine mutation.** None at this stage (identity only). Service-id constants live in `contractor-capacity.ts`.
- **Scheduler/Night caller.** None for discovery reads.
- **Persisted state and invariants.** No persisted state for identity. `assertScheduledItems` (`src/farmbench/engine/state/invariants-extra.ts` L754–774) accepts every `CONTRACTOR_SERVICE_IDS` member, including `till`.
- **Observation/alert.** `get_machinery_status`, `get_contractor_market`, `get_shared_market`, `get_contractor_rate` are all phase-`*` reads; `contractorMarketView` labels each row with `CONTRACTOR_SERVICE_LABELS[service]`.
- **Ledger/NAV.** None.
- **Exact source symbol.** `src/farmbench/engine/contractor-capacity.ts#contractorPoolCrewDays` / `#PEAK_WEEK` / `#BASE_POOL_CREW_DAYS`; `src/farmbench/tools/registry/machinery.ts#CONTRACTOR_SERVICES`.
- **Evidence class.** source-verified; `contractor-quote.test.ts` (committed-artifact) asserts the eight-week surface but was not run.

## Notes

- `CONTRACTOR_SERVICES` in `machinery.ts` (L401–411) duplicates `CONTRACTOR_SERVICE_IDS` in `contractor-capacity.ts` (L27–37). Both include `till` once; this is a low-risk duplication, not a second registration.
- `get_shared_market`'s enum (`PUBLISHED_CONTRACTOR_SERVICES`) is narrower than the hire surface (it omits `drill` and `baling`); `till` is included, so this does not block the audited entity (recorded as CT-16, Low).
