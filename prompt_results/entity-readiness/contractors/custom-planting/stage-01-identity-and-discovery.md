# Stage 1 — Identity, service ID and discovery (§3.1)

**Stage verdict: Fully functional for exposure/identity; observation of `contractorSource` is split across tools (Medium). Evidence class: source-verified.** No runtime probe was run.

## Evidence matrix

| Claim | Exact source symbol | Class | Gate | Result |
|---|---|---|---|---|
| Service id is exactly `plant` | `src/farmbench/engine/contractor-capacity.ts#ContractorService` (14–23, `plant` at 22) | source-verified | Exposed | pass |
| `CONTRACTOR_SERVICES` carries `plant` once | `src/farmbench/tools/registry/machinery.ts#CONTRACTOR_SERVICES` (92–102, `plant` at 100) | source-verified | Exposed | pass |
| `BASE_RATE_CENTS.plant = 3200` | `src/farmbench/engine/contractor-capacity.ts#BASE_RATE_CENTS` (26–36, plant at 34) | source-verified | Exposed | pass |
| `PEAK_WEEK.plant = 6` | `src/farmbench/engine/contractor-capacity.ts#PEAK_WEEK` (39–49, plant at 47) | source-verified | Exposed | pass |
| `SEASON_SPREAD_WEEKS = 3` | `src/farmbench/engine/contractor-capacity.ts#SEASON_SPREAD_WEEKS` (52) | source-verified | Exposed | pass |
| `BASE_POOL_CREW_DAYS.plant = 30` | `src/farmbench/engine/contractor-capacity.ts#BASE_POOL_CREW_DAYS` (55–65, plant at 63) | source-verified | Exposed | pass |
| operation is `plant`, distinct from `drill` (2800¢ / pool 20 / separate entry) | `contractor-capacity.ts#BASE_RATE_CENTS` (34–35), `#BASE_POOL_CREW_DAYS` (63–64); `machinery.ts` (961–962) | source-verified | Exposed | pass |
| `hire_contractor` and `get_contractor_market` expose the service exactly once, provider-visible | `src/farmbench/tools/registry.ts#TOOL_REGISTRY` (380–429), `TOOL_BY_NAME` duplicate guard (432–441), `#providerVisibleTools` (520–522), `machinery.ts` (843–884, 886–1427) | source-verified | Exposed | pass |
| Closed schema admits `service`, `fieldId`, `startDay`, `bookOnly`, `acres`, `rateCentsPerAcre`, `bookingId` | `src/farmbench/tools/input-schema-fallbacks.json#tools.hire_contractor`; `src/farmbench/tools/input-schema-fallbacks.ts#fallbackArgKeysFor` (574–590); `src/farmbench/tools/registry.ts#fallbackInputSchema` (243–256), `#TOOL_REGISTRY` (392–402) | source-verified | Exposed | pass |
| 8 published weeks of quotes | `machinery.ts#get_machinery_status` (206–233), `machinery.ts#get_contractor_market` (854–868) | source-verified | Observable | pass |
| `contractorSource` is `npc_arena` / `seeded_regional_market` | `src/farmbench/tools/registry/advanced-systems.ts#competitorsTool` (1792–1812, discriminator 1808–1811); `PUBLISHED_CONTRACTOR_SERVICES` (111–117) | source-verified | Observable | partial — lives on `get_competitors`, not `get_shared_market` |
| `hire_contractor` hidden when `externalLaborAllowed(state) === false` | `src/farmbench/tools/registry.ts#availableToolsForState` (510–512); `src/farmbench/engine/labour-management.ts#externalLaborAllowed` (127–130); `src/farmbench/runner/dispatcher.ts#EXTERNAL_LABOR_GATED_TOOLS` check (967–979), `src/farmbench/tools/tool-codes.ts#EXTERNAL_LABOR_GATED_TOOLS` (95–100) | source-verified | Reachable | pass |
| Named symbols `hireContractorToolEntry` / `getContractorMarketToolEntry` | absent; both are inline objects in `machineryToolEntries` | source-verified | Exposed | drift (Low, CP-12) |

## Full trace

- **Public tool/action + exact schema.** `get_machinery_status` (domain `machinery`, action `status`, phase `*`, generated closed schema from `input-schema-fallbacks.json`); `get_contractor_market` (action `get_contractor_market`, phase `*`, generated closed schema); `hire_contractor` (action `hire_contractor`, phase `M/A/E`, generated closed schema with `dry_run` injected by `DRY_RUN_DOMAINS` at `registry.ts#TOOL_REGISTRY` 384–397 and `exportToolSchemas` 615–629). Export projection: `registry.ts#exportToolSchemas` (586–645).
- **Registration / availability predicate.** One registry (`machinery.ts#machineryToolEntries` 180). Phase index `registry.ts#TOOLS_BY_PHASE` (452–468). State filter `availableToolsForState` (498–517) with the explicit hire gate at 510–512; dispatcher rechecks at `dispatcher.ts` 967–979 and 1106–1135.
- **Handler.** `machinery.ts#get_machinery_status.invoke` (190–304) builds `contractor.quotes`; `#get_contractor_market.invoke` (851–883) builds `quotes`/`nextWeekWithCapacity`; `#hire_contractor.invoke` (894–1425) dispatches service.
- **Engine mutation.** Read-only for the two discovery tools. The service constants are consumed by `contractorWeekQuote` (`contractor-capacity.ts` 229–256) and `contractorRate` (`commercial-helpers.ts` 8–18).
- **Scheduler / Night caller.** None for discovery. Night settlement of a booked service is traced in stage 9.
- **Persisted state + invariants.** No mutation; `state.scheduled` is read by `machinery.ts#bookedCrewDaysForWeek` (105–118). No contractor-specific invariant exists in `engine/state/` (source-verified absence).
- **Observation / alert.** `src/farmbench/engine/observe.ts#Observation.contractor` (1503–1513) and `src/farmbench/engine/observe-views.ts` (2372–2384) expose bookings and `npcContractorCapacityPct` only. `allowExternalLabor` is published at `observe.ts` 1749. `profit-opportunities.ts` (298–300) advertises `hire_contractor` with prerequisite "cash and an available contractor week".
- **Ledger / NAV settlement.** None at discovery.
- **Exact source symbols.** All symbols in the matrix above; primary anchors `contractor-capacity.ts#ContractorService`, `#BASE_RATE_CENTS`, `#PEAK_WEEK`, `#SEASON_SPREAD_WEEKS`, `#BASE_POOL_CREW_DAYS`, `machinery.ts#CONTRACTOR_SERVICES`, `registry.ts#TOOL_REGISTRY`, `registry.ts#providerVisibleTools`, `registry.ts#exportToolSchemas`.

## Findings

CP-08 (quote divergence between the two read tools), CP-09 (`contractorSource` and booking detail not on `get_shared_market`/observation), CP-12 (missing exported symbol names). All evidence source-verified; runtime not re-probed.
