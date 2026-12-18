# Stage 1 — Identity, service ID and discovery

**Question:** is `tiling` one real, registered, provider-visible service with the published constants and a complete schema, discoverable without hidden state?

**Verdict: Pass for identity and discovery; one High pricing-authority drift (TDI-H2).**

## Evidence matrix

| Claim | Authority (exact symbol) | Evidence class | Result |
|---|---|---|---|
| Service id is exactly `tiling` | `src/farmbench/engine/contractor-capacity.ts#ContractorService`, `#CONTRACTOR_SERVICE_IDS` | source-verified | Pass |
| Display name "Tile drainage installation" | `#CONTRACTOR_SERVICE_LABELS.tiling`; re-declared in `src/farmbench/tools/registry/machinery.ts#CONTRACTOR_SERVICE_LABELS` | source-verified | Pass (duplicated map) |
| Base rate 12,000¢/acre | `#BASE_RATE_CENTS.tiling = 12_000` | source-verified | Pass |
| `PEAK_WEEK.tiling = 38` | `#PEAK_WEEK.tiling` | source-verified | Pass |
| `SEASON_SPREAD_WEEKS = 3` | `#SEASON_SPREAD_WEEKS` | source-verified | Pass |
| `BASE_POOL_CREW_DAYS.tiling = 12` | `#BASE_POOL_CREW_DAYS.tiling` | source-verified | Pass |
| Operation `till` | `src/farmbench/tools/registry/machinery/hire-contractor.ts` `opMap.tiling = 'till'`; `src/farmbench/engine/coop-system.ts#contractorBookingWorkOrder` maps `tiling → till` | source-verified | Pass (the recorded order is `till`; the field effect is not tillage — see stage 2) |
| `hire_contractor` registered exactly once | `machineryToolEntries` → `src/farmbench/tools/registry.ts#TOOL_REGISTRY`; duplicate-name guard at `TOOL_REGISTRY` construction throws `duplicate tool name in registry` | source-verified | Pass |
| `get_contractor_market` registered exactly once | `machinery.ts#getContractorMarketToolEntry` | source-verified | Pass |
| Provider-visible and agent-admitted | `src/farmbench/tools/registry.ts#isAgentAdmitted` (`placeholder !== true && agentSafe !== false`), `#providerVisibleTools`, `#exportToolSchemas` | source-verified | Pass |
| Phase/domain | `hire_contractor`: `phase 'M/A/E'`, `domain 'machinery'`; `get_contractor_market`/`get_machinery_status`: `phase '*'` | source-verified | Pass |
| Schema admits the handler's arguments | generated closed schema from `src/farmbench/tools/input-schema-fallbacks.ts#fallbackArgKeysFor('hire_contractor')` + `CONTRACTOR_BOOKING_HANDLER_ARG_KEYS` + `registry.ts#withRequiredArgs` (`service`/`operation`, `fieldId`/`field_id` required alternatives) | source-verified | Pass (schema is broad/kitchen-sink, a Low schema-quality note) |
| `get_machinery_status` publishes 8 weeks of quotes | `machinery.ts#contractorMarketView(state, seed, 8)` | source-verified | Pass |
| `get_shared_market` publishes `contractorSource` | `src/farmbench/tools/registry/foundation.ts#sharedMarketReport`; `src/farmbench/engine/competitor-arena.ts#competitorArenaSummary` returns `'npc_arena' \| 'seeded_regional_market'` | source-verified | Pass |
| `hire_contractor` hidden when external labour is off | `src/farmbench/tools/registry.ts#availableToolsForState` line 1071; `src/farmbench/engine/labour-management.ts#externalLaborAllowed`; dispatcher second gate `src/farmbench/runner/dispatcher.ts#invokeToolCore` via `src/farmbench/tools/tool-codes.ts#EXTERNAL_LABOR_GATED_TOOLS` | source-verified | Pass |
| Published tiling quote matches the hire rate | `machinery.ts#publishedRatePerAcreCents` returns `tileInstallationCostCents(1, DEFAULT_TILE_SYSTEM)` = 95,000¢/acre, while `hire-contractor.ts#tilingRatePerAcre` charges `contractorRate(12_000, adjusted)` ≤ 30,000¢/acre | source-verified | **Fail — TDI-H2** |

## Full trace

1. **Registry.** `machineryToolEntries` (`src/farmbench/tools/registry/machinery.ts`, order 72) contains `hireContractorToolEntry`, `get_contractor_market` (72.0-ish, order 71.9) and `cancel_contractor_booking` (72.5). `src/farmbench/tools/registry.ts` spreads `machineryToolEntries` once into `orderedTools`; the name index throws on a duplicate, so there is exactly one registry entry per name by construction.
2. **Schema export.** `exportToolSchemas()` maps `providerVisibleTools()`; `hire_contractor` is admitted (`isAgentAdmitted`). Its `inputSchema` is generated from the fallback key set because the entry declares no hand-written `inputSchema`; `withRequiredArgs` adds the `allOf` alternatives for `service|operation` and `fieldId|field_id`. `validateToolArgs` enforces `validationInputSchema` (alias-expanded, closed broad migration schema) at dispatch.
3. **Availability.** `availableToolsForState` applies the phase index, `isAgentAdmitted`, the entry's `available` predicate (`externalLaborAllowed` for `hire_contractor`), the `prerequisite` test (none), and the extra external-labour block at line 1071. The dispatcher independently refuses `EXTERNAL_LABOR_DISABLED` for the gated set, so hiding and dispatch agree.
4. **Discovery.** `get_machinery_status` and `get_contractor_market` both call `machinery.ts#contractorMarketView`; `get_shared_market` calls `foundation.ts#sharedMarketReport`; the observation publishes `contractor.quotes` from `observe-views.ts#...` (tiling strip at line 5784). All include `tiling`.
5. **Constants actually used.** `contractorPoolCrewDays` reads `BASE_POOL_CREW_DAYS[service]`; `contractorBookedShare` reads `PEAK_WEEK[service]` and `SEASON_SPREAD_WEEKS`; `contractorWeekQuote` composes them; `tilingRatePerAcre` reads `BASE_RATE_CENTS.tiling` through `contractorRate`.

## Stage findings

- **TDI-H2 (High).** The tiling price authority is split: the market readouts publish 95,000¢/acre from `DEFAULT_TILE_SYSTEM.installCostCentsPerAcre` while the hire charges the 12,000–30,000¢/acre capacity curve. See `findings-and-fixes.md`.
- Low schema note: the generated `hire_contractor` input schema is a union of hundreds of unrelated farm arguments (from `COMMON_TOOL_ARG_KEYS`), with no `required` array (required alternatives live in `allOf`). It admits the tiling arguments but leaks the whole farm vocabulary into one tool surface.

## Not re-probed

Whether `availableToolsForState` returns `hire_contractor` in a real provider session with `allowExternalLabor: false` was not executed; the two source gates are read, not run.
