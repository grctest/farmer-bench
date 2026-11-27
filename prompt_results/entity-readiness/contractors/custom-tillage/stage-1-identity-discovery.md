# Stage 1 — Identity, service ID and discovery

Stage verdict: **Partially functional**. The `till` service exists exactly once with the advertised constants and is provider-visible through three read tools plus one mutation tool; the exported schema does not require a service or field, and the `contractorSource` label lives on a differently-named tool than the prompt's "shared market" read.

Persona: seed `farmbench` fallback / `standard` ruleset / opening farm with a field and cash / 365-day horizon. Dispatcher probes **not authorized**; runtime **not re-probed**.

## Evidence matrix

| Material claim | Exact source symbol (file:line) | Evidence class |
|---|---|---|
| Service ID is exactly `till`, distinct from `tiling` | `src/farmbench/engine/contractor-capacity.ts#ContractorService` :14-23; `src/farmbench/tools/registry/machinery.ts#CONTRACTOR_SERVICES` :92-102 | source-verified |
| Base rate 2500¢/acre | `contractor-capacity.ts#BASE_RATE_CENTS` :26-36 (`till: 2500` :33) | source-verified |
| Peak week 5, spread 3, pool 30 crew-days | `contractor-capacity.ts#PEAK_WEEK` :39-49 (`till: 5` :46); `#SEASON_SPREAD_WEEKS` :52; `#BASE_POOL_CREW_DAYS` :55-65 (`till: 30` :62) | source-verified |
| Operation is `till` | `machinery.ts#hire_contractor` opMap :1224-1235 (`till: 'till'` :1231) | source-verified |
| Exactly one `hire_contractor` / `get_contractor_market` registration | `machinery.ts#machineryToolEntries` :180, 843-884, 885-1427; `src/farmbench/tools/registry.ts#TOOL_REGISTRY` :380-441 (duplicate-name throw :435-437) | source-verified |
| Provider visibility and exported schema | `registry.ts#providerVisibleTools` :520-522; `#exportToolSchemas` :586-644; `#toolViewFor` :539-556 | source-verified |
| 8 weeks of quotes published | `machinery.ts#get_machinery_status` :206-233; `#get_contractor_market` :854-868 | source-verified |
| `contractorSource` `npc_arena` / `seeded_regional_market` | `src/farmbench/tools/registry/advanced-systems.ts#competitorsTool` :1780-1815 (source expression :1808-1811) | source-verified |
| `get_shared_market` does not publish `contractorSource` | `src/farmbench/tools/registry/foundation.ts#sharedMarketReport` :612-620; `#get_shared_market` tool :148-151 | source-verified |
| `hire_contractor` hidden when external labour disallowed | `registry.ts#availableToolsForState` :498-517 (special case :510-512); `src/farmbench/runner/dispatcher.ts` :966-979, :1106-1135 | source-verified |
| Fallback schema admits service/field/rate/lead-time args | `src/farmbench/tools/input-schema-fallbacks.json` `tools.hire_contractor`; `src/farmbench/tools/input-schema-fallbacks.ts#fallbackArgKeysFor` :574-590; `#COMMON_TOOL_ARG_KEYS` :422-571 | source-verified |
| No required service/field alternatives in schema | `registry.ts#REQUIRED_TOOL_ARGS` :259-313 (no `hire_contractor` entry) | source-verified |
| Design intent (published catalog/market) | `lat.md/machinery-labor.md#Contractor capacity` :43-47; `lat.md/tool-catalog.md#Machinery and labor` :31-35 | committed-artifact |

## Full trace

- **Public tool/action + exact schema.** `get_machinery_status` — domain `machinery`, action `status`, phase `*`, generated schema from `fallbackInputSchema('get_machinery_status','machinery')` (keys in `input-schema-fallbacks.json`), provider input schema closed with `additionalProperties:false` and `dry_run` injected because `machinery` is a dry-run domain (`registry.ts#exportToolSchemas` :611-629). `get_contractor_market` — domain `machinery`, action `get_contractor_market`, phase `*`, generated fallback schema (no per-tool JSON entry → `['action']` + `COMMON_TOOL_ARG_KEYS`). `get_competitors` — domain `competitors`, action `get_status`, phase `*`, read-only. `hire_contractor` — domain `machinery`, action `hire_contractor`, phase `M/A/E`, generated closed schema whose per-tool keys include `service`, `operation`, `fieldId`/`field_id`, `acres`, `rate`/`rateCentsPerAcre`, `bookOnly`/`book_only`, `startDay`/`start_day`, `endDay`/`end_day`, `boundaryId`, `grade`, `cancellationPct`/`cancellation_pct`. Source: `machinery.ts` :183-190, :844-851, :887-894; `advanced-systems.ts` :1780-1789; `input-schema-fallbacks.json#tools.hire_contractor`. **Evidence: source-verified.**
- **Registration/availability predicate.** `machineryToolEntries` orders 43, 71.9, 72, 72.5 spread into `TOOL_REGISTRY`, sorted at :381, uniqueness asserted at :432-441; `providerVisibleTools` hides only `placeholder === true`. `availableToolsForState` filters by phase (`isToolAvailableInPhase`, `registry.ts#toolsForPhase` :480-483) and by `externalLaborAllowed(state)` for `hire_contractor` (:510-512); dispatcher independently rejects `EXTERNAL_LABOR_GATED_TOOLS` when `allowExternalLabor === false` (`dispatcher.ts` :968-979) and rejects tools not in `availableToolsForSession` (:1106-1135). Source: `registry.ts` :380-441, :480-522; `dispatcher.ts` :480-482, :966-979, :1106-1135. **Evidence: source-verified.**
- **Handler.** Read handlers `machinery.ts#get_machinery_status` :190-233, `#get_contractor_market` :851-882; `advanced-systems.ts#competitorsTool.invoke` :1790-1814; mutation handler `machinery.ts#hire_contractor.invoke` :894-1425. Dispatcher validates (`validateToolArgs`, `dispatcher.ts#invokeToolCore` :1169-1179), normalizes snake_case (`normalizeToolArgKeys`, :1385-1389; `registry-types.ts#TOOL_ARG_ALIASES` :206-269), then invokes. **Evidence: source-verified.**
- **Engine mutation.** None for the three discovery reads; `hire_contractor` mutates (traced in stages 2 and 4). Constants in `contractor-capacity.ts` are module-level and read-only. **Evidence: source-verified.**
- **Scheduler/Night caller.** Discovery reads are phase `*` and callable in any interactive phase; `hire_contractor` only in M/A/E by tool declaration, enforced at `availableToolsForState` and `invokeToolCore` phase gate (:1014-1035). **Evidence: source-verified.**
- **Persisted state + invariants.** `till` identity is a type/const, not persisted; the reputation score that shapes quotes is persisted in `state.reputation.counterparties` and read via `getCounterpartyReputation` (`machinery.ts#contractorContext` :120-130). `assertStateInvariants` runs each tick (`tick.ts#runTick` :80-105). **Evidence: source-verified.**
- **Observation/alert.** `buildObservation` publishes `contractor.bookings[]` (`{id, kind, dueDay, dueYearIndex, amountCents}`) and `npcContractorCapacityPct` (`observe.ts#Observation.contractor` :1503-1513; `observe-views.ts` :2372-2384), plus `allowExternalLabor` (:1749). The opportunity catalog exposes `custom_capacity` with `tool: 'hire_contractor'`, `requires: 'cash and an available contractor week'` (`profit-opportunities.ts` :296-301). **Evidence: source-verified.**
- **Ledger/NAV settlement.** Discovery reads do not post. **Evidence: source-verified.**
- **Exact source symbols.** `contractor-capacity.ts#BASE_RATE_CENTS#BASE_POOL_CREW_DAYS#PEAK_WEEK#SEASON_SPREAD_WEEKS`, `machinery.ts#CONTRACTOR_SERVICES#get_machinery_status#get_contractor_market#hire_contractor`, `advanced-systems.ts#competitorsTool`, `foundation.ts#get_shared_market`, `registry.ts#TOOL_REGISTRY#providerVisibleTools#availableToolsForState#exportToolSchemas#REQUIRED_TOOL_ARGS`. **Evidence: source-verified.**

## Gate assessment

| Gate | Verdict | Note |
|---|---|---|
| Exposed | Partial | One registration each, provider-visible, correct constants; schema lacks required service/field (CT-06). |
| Reachable | Pass | Read tools phase `*`; hire gated by phase + external labour predicate. |
| Executed | Pass (reads) | Handlers are live and return quotes/source; no dispatcher probe run. |
| Effective | Pass | Published constants and source label drive the quotes that are returned. |
| Observable/recoverable | Partial | `contractorSource` on `get_competitors`, not `get_shared_market` (CT-15). |
| Settled/durable | N/A | Discovery only. |
| Repeatable/economical | N/A | Discovery only. |

Findings: CT-06, CT-10, CT-15 (see [findings-and-fixes.md](findings-and-fixes.md)).
