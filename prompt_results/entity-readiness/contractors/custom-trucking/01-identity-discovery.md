# Stage 01 — Identity, service ID and discovery

**Status:** Pass (source-verified). **Evidence class:** source-verified.

## What the world is supposed to expose

`trucking` is one of nine `ContractorService` values. It has display name
"Custom trucking", base rate 900¢/acre, peak week 31, 3-week seasonal spread,
50 base crew-days/week, and maps to the `haul` work-order operation. It must be
exposed once through `hire_contractor`, once through `get_contractor_market`,
once through `get_machinery_status` (8 quotes), and once through
`get_shared_market` (`contractorSource` + `contractorCapacity` rows). It must
be hidden when external labour is disallowed, and must not be an alias of
`hauling` or elevator `scheduleHaul`.

## Evidence matrix

| Check | Evidence | Class |
|---|---|---|
| Service id exists in union | `ContractorService` includes `'trucking'` — `src/farmbench/engine/contractor-capacity.ts#ContractorService` | source-verified |
| Service id list | `CONTRACTOR_SERVICE_IDS` contains `'trucking'` once — `contractor-capacity.ts#CONTRACTOR_SERVICE_IDS` | source-verified |
| Display name | `CONTRACTOR_SERVICE_LABELS.trucking === 'Custom trucking'` — `contractor-capacity.ts#CONTRACTOR_SERVICE_LABELS` | source-verified |
| Base rate | `BASE_RATE_CENTS.trucking === 900` — `contractor-capacity.ts#BASE_RATE_CENTS` | source-verified |
| Peak week | `PEAK_WEEK.trucking === 31` — `contractor-capacity.ts#PEAK_WEEK` | source-verified |
| Spread | `SEASON_SPREAD_WEEKS === 3` (scalar) — `contractor-capacity.ts#SEASON_SPREAD_WEEKS` | source-verified |
| Base pool | `BASE_POOL_CREW_DAYS.trucking === 50` — `contractor-capacity.ts#BASE_POOL_CREW_DAYS` | source-verified |
| Operation | `CONTRACTOR_SERVICE_FOR_OPERATION` has no `trucking` key; the tool maps `trucking: 'haul'` — `hire-contractor.ts` opMap | source-verified |
| Next enabling tool | `CONTRACTOR_SERVICE_ENABLING_TOOL.trucking === 'haul_load'` | source-verified |
| `hire_contractor` registration | `hireContractorToolEntry` order 72 — `src/farmbench/tools/registry/machinery/hire-contractor.ts#hireContractorToolEntry` | source-verified |
| `get_contractor_market` registration | order 71.9 — `src/farmbench/tools/registry/machinery.ts` (entry) and `#getContractorMarketToolEntry` export | source-verified |
| `get_machinery_status` quotes | published under `data.contractor.quotes[]` with `weeks` and `nextAvailableWeek` — `machinery.ts#contractorMarketView`, `get_machinery_status` handler | source-verified |
| Dedicated registry list | `CONTRACTOR_SERVICES` (module-local) contains `'trucking'` once — `machinery.ts` | source-verified |
| Shared market | `PUBLISHED_CONTRACTOR_SERVICES` contains `'trucking'`; `sharedMarketReport` publishes `contractorSource` and `contractorCapacity` — `src/farmbench/tools/registry/advanced-systems.ts#PUBLISHED_CONTRACTOR_SERVICES`, `foundation.ts#sharedMarketReport` | source-verified |
| `contractorSource` union | `'npc_arena' \| 'seeded_regional_market'` — `competitor-arena.ts` and `foundation.ts` | source-verified |
| External-labour hidden | `availableToolsForState` returns false for `hire_contractor` when `!externalLaborAllowed(state)`; dispatcher also emits `EXTERNAL_LABOR_DISABLED` — `registry.ts#availableToolsForState`, `dispatcher.ts` | source-verified |
| Distinct from hauling | `hauling` base 700 / pool 60 vs `trucking` 900 / pool 50; separate seeded draw keyed on service id; both map to `operation: haul` but are distinct service ids — `contractor-capacity.ts` | source-verified |
| Not elevator delivery | No `scheduleHaul`/`schedule_delivery` call inside the trucking branch; it returns `nextEnablingTool: 'haul_load'` | source-verified |

## Complete trace (stage 01)

- **Public tools / actions**
  - `hire_contractor` (`domain: machinery`, `action: hire_contractor`, `phase: M/A/E`).
  - `get_contractor_market` (`domain: machinery`, `action: get_contractor_market`, `phase: '*'`).
  - `get_machinery_status` (`domain: machinery`, `action: status`, `phase: '*'`).
  - `get_shared_market` (`domain: competitors`, `action: get_shared_market`, `phase: '*'`).
  - `cancel_contractor_booking` (`domain: machinery`, `action: cancel_booking`, `phase: M/A/E`).
- **Exact schema (relevant props)**
  - `hire_contractor` provider schema (generated from `input-schema-fallbacks.json`
    + `REQUIRED_TOOL_ARGS`) admits `service`/`operation`, `fieldId`/`field_id`,
    `acres`, `startDay`/`start_day`, `endDay`/`end_day`, `bookOnly`/`book_only`,
    `rateCentsPerAcre`/`rate`, `lotId`/`lot_id`, `bushels`/`qty`/`quantity`,
    `dest`/`destination`, `boundaryId`/`boundary_id`, `grade`,
    `cancellationPct`/`cancellation_pct`, and `cropId`/seed keys. Required
    alternatives: `['service','operation']`, `['fieldId','field_id']`.
  - `get_contractor_market` has a hand-written schema with `additionalProperties: false`.
  - `get_shared_market` has an explicit `service`/`contractor_service`/
    `contractorService` enum bounded by `PUBLISHED_CONTRACTOR_SERVICES`.
  - `cancel_contractor_booking` admits `bookingId`/`booking_id`/`id`.
- **Registration / availability predicate**
  - `hire_contractor`: `available: externalLaborAllowed` plus the
    `availableToolsForState` block on `!externalLaborAllowed(state)`; phase
    gate `isToolAvailableInPhase` (`M/A/E`).
  - Read tools are `phase: '*'`.
- **Handler**
  - `hireContractorToolEntry.tool.invoke` (bookOnly/startDay branch and
    immediate branch) — `hire-contractor.ts`.
  - `get_contractor_market` / `get_machinery_status` call
    `contractorMarketView(state, seed, 8)` — `machinery.ts`.
  - `get_shared_market` handler at `foundation.ts` → `sharedMarketReport`.
- **Engine mutation** — none for discovery; `contractorWeekQuote` derives all
  fields from seed + service + week + year.
- **Scheduler/Night caller** — none (read-only).
- **Persisted state / invariants** — deterministic derivation from
  `state.clock`, `state.scheduled`, `state.reputation`, `state.competitors`,
  `state.contractorCapacityPct`; invariants for scheduled items are in
  `invariants-extra.ts#assertScheduledItems`.
- **Observation / alert** — `buildObservation` includes `contractor.quotes`
  (including `trucking`), `contractor.bookings`, `contractor.contractorScore`,
  `contractor.contractorBand`, `contractor.contractorAllocationFactor`, and
  `allowExternalLabor` — `observe.ts` and `observe-views.ts`.
- **Ledger / NAV settlement** — not applicable to discovery.
- **Exact source symbols** — listed in the matrix.

## Notes

- `CONTRACTOR_SERVICES` in `machinery.ts` is a module-local const, not an
  export; the display label comes from `CONTRACTOR_SERVICE_LABELS`. This is
  intentional and has no agent-facing consequence.
- `get_machinery_status` publishes one `quote` row per service (the first
  week) augmented with `weeks[]` (8) and `nextAvailableWeek`; the earlier
  C-01 gap (row.weeks/nextAvailableWeek missing) is not present in current
  source.
- The 8-week `get_contractor_market` block and the `get_machinery_status` quote
  use the same `contractorMarketView` helper and therefore cannot disagree on
  booked share, rate, index or next bookable week.
