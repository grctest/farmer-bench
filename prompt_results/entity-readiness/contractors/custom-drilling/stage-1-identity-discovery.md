# Stage 1 — Identity, service ID and discovery

**Stage verdict: Fully functional.** `drill` is a distinct `ContractorService`
with its own constants and exactly one registry entry per read/write tool. The
one caveat (CD-03) is about *which* read tool publishes `contractorSource`, not
about the identity itself.

## Persona anchors

Seed `1`, ruleset `standard`, opening `standard`, horizon day 1–365. The
March-1 crop-year week 6 peak (`PEAK_WEEK.drill = 6`) lands near run days 36–42.

## Evidence matrix

| Claim | Class | Source symbol (file:line) | Result |
|---|---|---|---|
| Service id is exactly `drill`, distinct from `plant` | source-verified | `engine/contractor-capacity.ts#ContractorService` :14-23 | union includes `drill` at :23 |
| Display/identity carried once in the custom-hire catalog | source-verified | `tools/registry/machinery.ts#CONTRACTOR_SERVICES` :92-102 | `drill` at :101; no duplicate |
| Base rate 2800¢/acre vs plant 3200¢/acre | source-verified | `contractor-capacity.ts#BASE_RATE_CENTS` :26-36 | `drill: 2800` :35, `plant: 3200` :34 |
| Peak week 6, spread 3 weeks, pool base 20 crew-days | source-verified | `contractor-capacity.ts#PEAK_WEEK` :39-49; `#SEASON_SPREAD_WEEKS` :52; `#BASE_POOL_CREW_DAYS` :55-65 | `drill:6` :48, `3` :52, `drill:20` :64 |
| Operation resolves to `plant` but service stays `drill` | source-verified | `machinery.ts#hire_contractor` `opMap` :1224-1235 | `drill: 'plant'` :1233 |
| Write tool exposed once, provider-visible, schema admits all actions | source-verified | `machinery.ts#hire_contractor` :885-1427; `registry.ts#TOOL_BY_NAME` :432-441; `exportToolSchemas` :586-645 | one entry, no placeholder |
| Read tools exposed once | source-verified | `machinery.ts#get_machinery_status` :183-305; `#get_contractor_market` :842-884 | both phase `*`, provider-visible |
| 8 weeks of quotes published | source-verified | `machinery.ts:206-233`; `machinery.ts:854-869` | `length: 8`, `weekCount = 8` |
| `contractorSource` published (`npc_arena`/`seeded_regional_market`) | source-verified | `registry/advanced-systems.ts#competitorsTool` :1805-1811 | present there, **not** in `get_shared_market` (`foundation.ts#sharedMarketReport` :612-620) — CD-03 |
| `hire_contractor` hidden when external labour disallowed | source-verified | `registry.ts#availableToolsForState` :510-512; `runner/dispatcher.ts` :966-979; `tool-codes.ts#EXTERNAL_LABOR_GATED_TOOLS` :95-100; `labour-management.ts#externalLaborAllowed` :128-130 | hidden in both layers |
| Not collapsed into an alias of `plant` | source-verified | `CONTRACTOR_SERVICES` :92-102; `validServices` :953-970; `BASE_RATE_CENTS` :35 | three independent distinctions |

## Full trace

| Trace element | Detail |
|---|---|
| Public tool/action + exact schema | `hire_contractor` (domain `machinery`, action `hire_contractor`, phase `M/A/E`, `machinery.ts:888-891`). Generated closed schema from `input-schema-fallbacks.json` admits `service`, `operation`, `fieldId`/`field_id`, `acres`, `startDay`/`start_day`, `bookOnly`/`book_only`, `endDay`, `boundaryId`, `grade`, `rateCentsPerAcre`/`rate`, `cancellationPct`; assembled at `registry.ts#TOOL_REGISTRY` :380-429. Read: `get_machinery_status` action `status`, phase `*`; `get_contractor_market` action `get_contractor_market`, phase `*` (no args). |
| Registration / availability predicate | `machineryToolEntries` :180-1508 → `orderedTools` → `TOOL_REGISTRY` :380; uniqueness asserted in `TOOL_BY_NAME` :432-441; `providerVisibleTools` :520-522; `availableToolsForState` :498-517 with `hire_contractor` predicate at :510-512; dispatcher gate `dispatcher.ts:966-979`. |
| Handler | `machinery.ts#hire_contractor` :894-1425; `service` read via `stringArg(input,'service') || stringArg(input,'operation')` :896-897; `validServices.includes(service)` :953-970. |
| Engine mutation | On booking: append `contractor_booking` to `state.scheduled` :1160-1164; on immediate use: append `contractorOrder` to `state.workOrders` :1391-1406. |
| Scheduler/Night caller | `tick.ts#runTick` systems loop :99-104; `systems.ts#createStandardSystems` :157-199 wires `createLaborSystem` :195-197. |
| Persisted state + invariants | `state.scheduled` (booking), `state.reputation`, `state.machinery`, `state.workOrders`; `assertStateInvariants` at `tick.ts:102-103`. |
| Observation / alert | `observe.ts#contractor` block :1503-1513; `observe-views.ts:2372-2384`; `get_contractor_market` data :870-881 (service weeks, `contractorScore`, `cancellationPct`). |
| Ledger / NAV settlement | None at identity stage; quote fields are read-only (`contractorWeekQuote` :229-256). |
| Exact source symbols | `contractor-capacity.ts#ContractorService#BASE_RATE_CENTS#PEAK_WEEK#SEASON_SPREAD_WEEKS#BASE_POOL_CREW_DAYS#contractorBaseRateCents`, `machinery.ts#CONTRACTOR_SERVICES#hireContractorToolEntry#getContractorMarketToolEntry`, `registry.ts#TOOL_REGISTRY#TOOL_BY_NAME#providerVisibleTools#exportToolSchemas#availableToolsForState`. |
| Evidence class | source-verified; no runtime probe. |

## Gate disposition

- **Exposed:** pass — one registry entry per tool, complete generated schema, provider-visible, no placeholder/shadow.
- **Reachable:** pass with default config; `hire_contractor` correctly hidden when `allowExternalLabor === false`.
- **Executed / Effective / Observable / Settled / Repeatable:** covered in later stages; identity itself does not mutate.

## Related findings

CD-03 (contractorSource published by `get_competitors`, not `get_shared_market`); CD-06 (cancel alias schema, nearby tool).
