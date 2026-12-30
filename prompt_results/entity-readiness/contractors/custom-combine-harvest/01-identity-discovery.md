# 01 — Identity, service ID and discovery

## Scope

Verify the service ID is exactly `combine_harvest`, that `CONTRACTOR_SERVICES` carries its display name, 3500¢/acre `BASE_RATE_CENTS`, `PEAK_WEEK = 30`, `SEASON_SPREAD_WEEKS = 3`, `BASE_POOL_CREW_DAYS = 24` and operation `harvest`, and that `hireContractorToolEntry` plus `getContractorMarketToolEntry` expose it once with a complete schema. Check `get_machinery_status` publishes 8 weeks of quotes and that `get_shared_market` exposes capacity with `contractorSource` `npc_arena` or `seeded_regional_market`. Confirm `hire_contractor` is hidden when `externalLaborAllowed(state)` is false, so discovery and booking agree rather than advertising an unusable service.

## Evidence matrix

| Claim | Evidence class | Source | Result |
|---|---|---|---|
| Service id is `combine_harvest` | source-verified | `src/farmbench/engine/contractor-capacity.ts#ContractorService`; `CONTRACTOR_SERVICE_IDS` | PASS — present in both |
| Display name "Custom combine harvest" | source-verified | `contractor-capacity.ts#CONTRACTOR_SERVICE_LABELS` | PASS |
| Base rate 3500¢/acre | source-verified | `contractor-capacity.ts#BASE_RATE_CENTS.combine_harvest` | PASS |
| Peak week 30 | source-verified | `contractor-capacity.ts#PEAK_WEEK.combine_harvest` | PASS |
| Spread 3 weeks | source-verified | `contractor-capacity.ts#SEASON_SPREAD_WEEKS` | PASS (3) |
| Base pool 24 crew-days | source-verified | `contractor-capacity.ts#BASE_POOL_CREW_DAYS.combine_harvest` | PASS |
| Operation `harvest` | source-verified | `contractor-capacity.ts#CONTRACTOR_SERVICE_FOR_OPERATION.harvest`; `hire-contractor.ts#opMap` | PASS |
| Exposed once by `hireContractorToolEntry` | source-verified | `tools/registry/machinery/hire-contractor.ts:232-1580`; `machinery.ts:2114` | PASS — one registration (order 72) |
| Exposed once by `getContractorMarketToolEntry` | source-verified | `tools/registry/machinery.ts:2081-2112`; `export const getContractorMarketToolEntry` at `:2167` | PASS |
| Provider-visible | source-verified | `registry.ts#providerVisibleTools` → `isAgentAdmitted` (no placeholder/agentSafe=false) | PASS |
| Complete exported schema | source-verified | `registry.ts#exportToolSchemas`; `REQUIRED_TOOL_ARGS.hire_contractor` at `registry.ts:531`; schema introspection confirmed required `service`/`operation` and `fieldId`/`field_id` alternatives, and accepted camel+snake booking args | PASS |
| `get_machinery_status` publishes 8 weeks | source-verified, runtime-probed | `tools/registry/machinery.ts:666` (`contractorMarketView(state, seed, 8)`); probe `machineryStatusWeekCount: 8`, `firstWeek: 0` | PASS |
| `get_shared_market` exposes `contractorSource` | source-verified, runtime-probed | `tools/registry/foundation.ts:978-981`, `:1062-1065`; probe `contractorSource: npc_arena` | PASS — `npc_arena` vs `seeded_regional_market` |
| `get_shared_market`'s two capacity blocks agree | runtime-probed | probe `contractorCapacityCombine.remainingCapacityPct: 100` / `quotedRateCents: 3500` vs `contractorWeeksCombineFirst.remainingCapacityPct: 45.45` / `quotedRateCents: 5070` | **FAIL — CH-04** |
| `get_shared_market` schema admits `combine_harvest` | source-verified | `foundation.ts:224-249` enum `PUBLISHED_CONTRACTOR_SERVICES` (includes `combine_harvest`) | PASS |
| `hire_contractor` hidden when external labour is false | source-verified | `hire-contractor.ts:248` (`available: externalLaborAllowed`); `registry.ts:1109`; dispatcher `EXTERNAL_LABOR_DISABLED` | PASS — three layers agree |
| `get_contractor_market` / `get_contractor_rate` also expose the service | source-verified | `machinery.ts:2081`; `markets.ts:382` | PASS |

## End-to-end trace

- **Tool surface**: `hire_contractor` (domain `machinery`, action `hire_contractor`, phase `M/A/E`, order 72) and `get_contractor_market` (phase `*`, order 71.9) plus `get_contractor_rate` (phase `*`, order 38) and `get_machinery_status` (phase `*`, order 43).
- **Registration/availability**: `TOOL_REGISTRY` → `providerVisibleTools()` → `availableToolsForState(state, phase)` applies `isAgentAdmitted`, `tool.available` (`externalLaborAllowed`), and the explicit `hire_contractor` external-labour filter at `registry.ts:1109`; dispatch repeats the check with `EXTERNAL_LABOR_GATED_TOOLS` (`dispatcher.ts`).
- **Handler**: `hireContractorToolEntry.tool.invoke` (`hire-contractor.ts`); read side `contractorMarketView`/`sharedMarketReport`.
- **Engine mutation**: none for read tools; `hire_contractor` writes a `contractor_booking` scheduled item (booked) or applies the field effect and posts the ledger (immediate), see stages 2/4.
- **Persisted state**: service id is written on the `ScheduledItemState.productId` and `contractorSpec.service`; observation reads both.
- **Observation**: `buildObservation().contractor` publishes `quotes.combineHarvest`, `contractorScore`, `contractorBand`, `contractorAllocationFactor`, `allowExternalLabor` and `bookings` (`observe-views.ts:8360+`, `observe.ts:6038`).
- **Ledger/NAV**: read tools post nothing.
- **Source symbols**: `contractor-capacity.ts#ContractorService`, `#BASE_RATE_CENTS`, `#PEAK_WEEK`, `#SEASON_SPREAD_WEEKS`, `#BASE_POOL_CREW_DAYS`, `#CONTRACTOR_SERVICE_IDS`, `#CONTRACTOR_SERVICE_LABELS`; `machinery.ts#CONTRACTOR_SERVICES`, `#contractorMarketView`, `#getContractorMarketToolEntry`; `foundation.ts#sharedMarketReport`.

## Runtime probe

`probes/probe-cch-audit.seed-cch-audit-01.ts` (seed `cch-audit-01`, day 1 morning):

- `get_machinery_status` → `contractor.quotes[service=combine_harvest].weeks.length = 8`, `firstWeek = 0`,
  first row `poolCrewDays: 27`, `remainingCapacityPct: 45.45`, `quotedRateCents: 5070`,
  `availableCrewDays: 12`.
- `get_shared_market { service: combine_harvest }` → `contractorSource: npc_arena`;
  `contractorCapacity` combine row says `remainingCapacityPct: 100`, `quotedRateCents: 3500`
  while `contractor.weeks[0]` says `45.45` / `5070` (CH-04, reproducible).
- Registry scan inside the probe confirmed one registration each for `hire_contractor`,
  `cancel_contractor_booking`, `get_contractor_market`, `get_contractor_rate`,
  `get_machinery_status`, `get_shared_market`.

## Stage verdict

**Partially functional (source-verified, runtime-probed).** Service identity, constants, one-shot registration, schema and external-labour gating all verify. Two discovery defects remain: `get_shared_market`'s two capacity blocks disagree when an NPC arena exists (`CH-04`, runtime-reproduced), and the local `CONTRACTOR_SERVICES` list is a private duplicate of the exported service-id list (`CH-08`, low).

## Findings

- `CH-04` — `get_shared_market` `contractorCapacity` ignores `npcBookedSharePct` while `contractor.weeks` applies it.
- `CH-08` — `machinery.ts#CONTRACTOR_SERVICES` duplicates `CONTRACTOR_SERVICE_IDS`.
