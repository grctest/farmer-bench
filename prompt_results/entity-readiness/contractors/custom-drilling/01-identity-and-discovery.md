# Stage 1 — Identity, service ID and how the agent discovers it

Run basis: see [README.md](README.md) (seed `scenario-custom-hire-operator`, ruleset `realism_v1`,
canonical opening, 365-day horizon). **Not runtime-probed.**

## Verdict: Partial

The service identity and every named constant are correct in source, and the two contractor tools are
registered exactly once. Discovery is incomplete: `get_shared_market` cannot be asked for `drill`
(its enum/handler allowlist omits the service even though the tool defaults to drill), and the
`hire_contractor` provider schema does not admit every argument its description and handler support.

## Evidence matrix

| Check | Source evidence | Class | Result |
| --- | --- | --- | --- |
| Service id is exactly `drill` | `src/farmbench/engine/contractor-capacity.ts#ContractorService` (union member), `#CONTRACTOR_SERVICE_IDS` | source-verified | Pass |
| Display name "Custom drilling" | `src/farmbench/engine/contractor-capacity.ts#CONTRACTOR_SERVICE_LABELS`; duplicated in `src/farmbench/tools/registry/machinery.ts#CONTRACTOR_SERVICE_LABELS` | source-verified | Pass (duplicated) |
| `BASE_RATE_CENTS.drill = 2800` | `src/farmbench/engine/contractor-capacity.ts#BASE_RATE_CENTS`; read through `#contractorBaseRateCents` | source-verified | Pass |
| `PEAK_WEEK.drill = 6` | `src/farmbench/engine/contractor-capacity.ts#PEAK_WEEK`; consumed only by `#contractorBookedShare` | source-verified | Pass |
| `SEASON_SPREAD_WEEKS = 3` | `src/farmbench/engine/contractor-capacity.ts#SEASON_SPREAD_WEEKS` | source-verified | Pass |
| `BASE_POOL_CREW_DAYS.drill = 20` | `src/farmbench/engine/contractor-capacity.ts#BASE_POOL_CREW_DAYS`; consumed by `#contractorPoolCrewDays` | source-verified | Pass |
| Operation is `plant` | `src/farmbench/tools/registry/machinery/hire-contractor.ts` `opMap.drill = 'plant'`; `CONTRACTOR_SERVICE_ENABLING_TOOL.drill = 'plant_field'` | source-verified | Pass |
| `hire_contractor` registered once, machinery domain, phase M/A/E | `src/farmbench/tools/registry/machinery/hire-contractor.ts#hireContractorToolEntry` (order 72); one grep hit | source-verified | Pass |
| `get_contractor_market` registered once, phase `*` | `src/farmbench/tools/registry/machinery.ts#getContractorMarketToolEntry` (order 71.9) | source-verified | Pass |
| Complete provider schema for `hire_contractor` | `src/farmbench/tools/registry.ts#fallbackInputSchema` + `#withRequiredArgs`; `src/farmbench/tools/input-schema-fallbacks.ts` has no `bookOnly`, `boundaryId`, `grade` or `rateCentsPerAcre` | source-verified | **Fail (partial surface)** — see CD-16 |
| `get_machinery_status` publishes 8 weeks of quotes | `src/farmbench/tools/registry/machinery.ts#get_machinery_status` calls `contractorMarketView(state, seed, 8)` | source-verified | Pass |
| `get_contractor_market` publishes 8 weeks | same `contractorMarketView(state, seed, 8)` in the 71.9 entry | source-verified | Pass |
| `get_shared_market` exposes drill capacity | `src/farmbench/tools/registry/foundation.ts#get_shared_market` validates `service` against `src/farmbench/tools/registry/advanced-systems.ts#PUBLISHED_CONTRACTOR_SERVICES`, which omits `drill` and `baling`; the description says "per-service capacity (tiling included)" and "default drill" | source-verified | **Fail** — see CD-07 |
| `contractorSource` is `npc_arena` or `seeded_regional_market` | `src/farmbench/engine/competitor-arena.ts#competitorArenaSummary`; surfaced by `sharedMarketReport` and `get_competitors` | source-verified | Pass |
| `hire_contractor` hidden when external labour is disallowed | `hireContractorToolEntry.tool.available = externalLaborAllowed`; `src/farmbench/tools/registry.ts#availableToolsForState` line "hire_contractor && !externalLaborAllowed"; dispatcher `EXTERNAL_LABOR_GATED_TOOLS` | source-verified | Pass |
| `drill` is not an alias of `plant` | distinct ids, distinct `BASE_RATE_CENTS` (2800 vs 3200), distinct `BASE_POOL_CREW_DAYS` (20 vs 30); they share the `plant` operation and `plant_field` by design | source-verified | Pass |

## Full trace

1. **Public tool/action.** `hire_contractor` (`machinery`/`hire_contractor`, phase `M/A/E`, order 72),
   `get_contractor_market` (`machinery`, phase `*`, order 71.9), `get_machinery_status`
   (`machinery`, phase `*`, order 43), `get_shared_market` (`competitors`, phase `*`, order 136).
2. **Registration.** Entries are spread into `src/farmbench/tools/registry.ts#TOOL_REGISTRY` and
   sorted by fractional order; a duplicate name would throw at module load, and each name appears
   exactly once.
3. **Availability predicate.** `availableToolsForState` applies phase first, then
   `tool.available(state)` (`externalLaborAllowed` for `hire_contractor`), then the explicit
   `hire_contractor` check and livestock-only gating. `get_machinery_status`,
   `get_contractor_market` and `get_shared_market` have no availability predicate.
4. **Dispatcher.** `invokeToolCore` repeats the external-labour gate through
   `EXTERNAL_LABOR_GATED_TOOLS`, then validates args with `validateToolArgs`.
5. **Handler.** `hireContractorToolEntry.invoke` resolves `service`/`operation`, validates it against
   its local nine-service array, and dispatches to the booking or immediate branch.
6. **Engine mutation.** Service constants come from `contractor-capacity.ts`; capacity and rate from
   `contractorPoolCrewDays`, `contractorBookedShare`, `contractorRemainingCapacityPct` and
   `contractorRate`.
7. **Scheduler/Night.** Bookings persist on `state.scheduled` and settle in
   `src/farmbench/engine/coop-system.ts#settleDueContractorBookings` from the labour Night pass.
8. **Persisted state.** `ScheduledItemState` with `kind: 'contractor_booking'`, `productId: 'drill'`,
   `supplierId: fieldId`, `quantity: crewDays`, `amountCents: lockedCostCents`,
   `contractorSpec {service, fieldId, weekIndex, crewDays, acres, startDay, endDay, ratePerAcreCents}`.
9. **Observation.** `src/farmbench/engine/observe-views.ts` builds `contractor.bookings` and
   `contractor.quotes.drill`; `get_machinery_status` and `get_contractor_market` publish the market.
10. **Ledger/NAV.** No cash moves at booking; the locked cost is charged at Night (or 25% on
    forfeiture). NAV marks the pending booking as a liability (see CD-01, Stage 9).

## Findings

- CD-07 (Medium): `get_shared_market` rejects an explicit `drill` service.
- CD-16 (Medium): provider schema omits described arguments.
- CD-17 (Low): duplicated service list and label tables.
