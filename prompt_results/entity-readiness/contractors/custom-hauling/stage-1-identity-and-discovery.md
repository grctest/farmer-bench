# Stage 1 — Identity, service ID and discovery

**Stage verdict: Partially functional.** The `hauling` service ID and all published constants are present and exposed exactly once, but the discovery surface promised by the prompt is split across tools and `get_shared_market` does not carry `contractorSource` or per-service crew-day capacity (CH-06). Evidence labels: all rows **source-verified** except design-intent rows marked **committed-artifact**; no runtime probing was performed.

## Evidence matrix

| Claim | Gate | Evidence (file:symbol:line) | Class | Result |
| --- | --- | --- | --- | --- |
| Service ID is exactly `hauling` in the capacity model | Exposed | `src/farmbench/engine/contractor-capacity.ts#ContractorService` :14–23; `machinery.ts#CONTRACTOR_SERVICES` :92–102 | source-verified | Pass |
| Display/registry catalogue carries `hauling` once | Exposed | `src/farmbench/tools/registry/machinery.ts#CONTRACTOR_SERVICES` :95 (single entry); `TOOL_REGISTRY` name-uniqueness assertion `registry.ts` :432–441 | source-verified | Pass |
| `BASE_RATE_CENTS.hauling = 700`, `PEAK_WEEK.hauling = 31`, `BASE_POOL_CREW_DAYS.hauling = 60`, `SEASON_SPREAD_WEEKS = 3` | Exposed / Effective | `contractor-capacity.ts#BASE_RATE_CENTS` :29, `#PEAK_WEEK` :42, `#BASE_POOL_CREW_DAYS` :58, `#SEASON_SPREAD_WEEKS` :52 | source-verified | Pass |
| Operation `haul` is the mapped operation | Exposed | `machinery.ts` `opMap` :1224–1235 (`hauling: 'haul'` :1227); `coop-system.ts#contractorBookingWorkOrder` :280–295 | source-verified | Pass |
| Provider-visible, non-placeholder registration | Exposed / Reachable | `machinery.ts#machineryToolEntries` order 71.9 (`get_contractor_market` :842–884) and order 72 (`hire_contractor` :885–1427); `registry.ts#providerVisibleTools` :520–522; `#exportToolSchemas` :586–644 | source-verified | Pass |
| `hire_contractor` hidden when external labour disallowed | Reachable | `registry.ts#availableToolsForState` :510–512; `dispatcher.ts` :966–979; `labour-management.ts#externalLaborAllowed` :128–130 | source-verified | Pass |
| Not aliased to elevator `scheduleHaul` | Exposed / Effective | `hire_contractor` action `hire_contractor` :888–890; separate `scheduleHaulBooking` `logistics.ts` :418–470; distinct scheduled kinds `contractor_booking` vs `delivery` :1153 / :441 | source-verified | Pass |
| `get_machinery_status` publishes 8 weeks of quotes | Observable | `machinery.ts#machineryToolEntries` :206–233 (`Array.from({length: 8})` :208) | source-verified | Pass |
| `get_shared_market` exposes capacity with `contractorSource` | Observable | `foundation.ts#get_shared_market` :146–153, `#sharedMarketReport` :612–620 returns only `competitorArenaSummary`; `contractorSource` is only in `advanced-systems.ts#competitorsTool` :1808–1811 | source-verified | **Fail (CH-06)** |
| Design intent for custom-hire capacity | Intent | `lat.md/machinery-labor.md#Contractor capacity` :43–47 | committed-artifact | Context |

## Full trace

| Trace element | Source reality |
| --- | --- |
| Public tool/action + exact schema | `get_machinery_status` (domain `machinery`, action `status`, phase `*`, description mentions eight-week contractor quotes) `machinery.ts:184–190`; closed fallback schema via `input-schema-fallbacks.json` key `get_machinery_status` (generic arg keys only — read-only). `get_contractor_market` (action `get_contractor_market`, phase `*`, read-only by `get_` prefix) `machinery.ts:845–850`. `hire_contractor` (action `hire_contractor`, phase `M/A/E`) `machinery.ts:888–893`; provider schema keys from `input-schema-fallbacks.json#hire_contractor` include `service`, `operation`, `fieldId`/`field_id`, `acres`, `rate`/`rateCentsPerAcre`, `startDay`/`start_day`, `endDay`/`end_day`, `bookOnly`/`book_only`, `boundaryId`, `grade`, `cancellationPct`/`cancellation_pct` |
| Registration / availability predicate | `TOOL_REGISTRY` built from ordered entries `registry.ts:380–429`; uniqueness asserted `:432–441`; `providerVisibleTools` `:520–522`; `availableToolsForState` `:498–517` with `hire_contractor` external-labour filter `:510–512`; provider offer filtered `providers/prompt.ts#providerToolsForSession` :731–755 |
| Handler | `machinery.ts` inline `invoke` for `get_contractor_market` :851–882 and `hire_contractor` :894–1424. Prompt-named symbols `hireContractorToolEntry` / `getContractorMarketToolEntry` do not exist as exports; the live entries are inline in `machineryToolEntries` |
| Engine mutation | Read entry: none (`state` returned unchanged :871, :235). `hire_contractor`: see stages 2/4/7 |
| Scheduler/Night caller | None at discovery; service pool recomputed from seed `contractor-capacity.ts#contractorPoolCrewDays` :90–107 |
| Persisted state + invariants | No new state for discovery. Registry uniqueness `:432–441`; standing persisted in `state.reputation` (`reputation.ts#adjustReputation` :119–151) |
| Observation / alert | `get_machinery_status` data `contractor: {weekIndex, quotes}` :238; `get_contractor_market` data `{firstWeek, weekCount, quotes, contractorScore, cancellationPct}` :874–880; `buildObservation` `allowExternalLabor` `observe.ts:1749` |
| Ledger / NAV settlement | None for discovery tools |
| Evidence class | source-verified for every source row; committed-artifact for design-intent row |

**Conclusion.** The identity/constants/registration gates pass. The specific discovery predicate "`get_shared_market` exposes capacity with `contractorSource`" fails: `contractorSource` is published by `get_competitors` (`advanced-systems.ts:1808–1811`) and `get_shared_market` publishes only the aggregate `npcContractorCapacityPct` (`competitor-arena.ts#competitorArenaSummary` :196–233). See CH-06.
