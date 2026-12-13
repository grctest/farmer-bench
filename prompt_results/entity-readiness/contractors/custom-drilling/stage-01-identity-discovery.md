# Stage 1 - Identity, service ID and discovery

Verdict: **Fully functional** (one Low drift: `get_shared_market` summary omits `drill`; DRL-09).

## Evidence matrix

| Gate | Trace | Evidence |
|---|---|---|
| Service id is exactly `drill` | `ContractorService` union and `CONTRACTOR_SERVICE_IDS` include `drill` | source-verified: `src/farmbench/engine/contractor-capacity.ts:20-43` |
| Display name | `CONTRACTOR_SERVICE_LABELS.drill = 'Custom drilling'` | source-verified: `contractor-capacity.ts:45-58`; duplicated in `src/farmbench/tools/registry/machinery.ts:413-438` (DRL-11) |
| Base rate 2,800c | `BASE_RATE_CENTS.drill = 2800` | source-verified: `contractor-capacity.ts:60-71` |
| Peak week 6 | `PEAK_WEEK.drill = 6` (same as `plant`) | source-verified: `contractor-capacity.ts:73-87` |
| Spread 3 weeks | single `SEASON_SPREAD_WEEKS = 3` used by `contractorBookedShare` | source-verified: `contractor-capacity.ts:87,150-175` |
| Pool 20 crew-days | `BASE_POOL_CREW_DAYS.drill = 20` (smaller than `plant` 30, `till` 30) | source-verified: `contractor-capacity.ts:89-100` |
| Operation `plant` | `drill` shares the `plant` crop operation; the immediate path maps `drill: 'plant'` | source-verified: `src/farmbench/tools/registry/machinery/hire-contractor.ts:776-786` |
| Exposed once | `hireContractorToolEntry` (order 72) registered once in `machineryToolEntries`; `getContractorMarketToolEntry` is a named export of the same array | source-verified: `src/farmbench/tools/registry/machinery.ts:1985-2058`, `hire-contractor.ts:190-210` |
| Provider-visible schema | `hire_contractor` has no `inputSchema`, so the dispatcher fallback (`fallbackArgKeysFor`) publishes handler keys incl. `service`, `fieldId`, `startDay`, `bookOnly`, `acres`, `rateCentsPerAcre`, `cropId`, `seedUnits`, `seedUnit`, `seedLotId` | source-verified: `src/farmbench/tools/input-schema-fallbacks.ts:1397-1408`; `src/farmbench/tools/registry.ts#exportToolSchemas` |
| Market read exposes `drill` | `get_machinery_status` and `get_contractor_market` iterate `CONTRACTOR_SERVICES` (9 services incl. `drill`) for 8 weeks | source-verified: `machinery.ts:413-438,459-512,676,1967-1975` |
| Shared market source | `contractorSource` is `npc_arena` when competitors exist, else `seeded_regional_market` | source-verified: `src/farmbench/engine/competitor-arena.ts:239-241`, `src/farmbench/tools/registry/foundation.ts:907-910,986-990` |
| `get_shared_market` summary | `PUBLISHED_CONTRACTOR_SERVICES` lists only till/plant/combine_harvest/spraying/hauling/trucking/tiling - `drill` and `baling` are absent from `contractorCapacity`; `service=drill` still selects the detailed block because it is the documented default | source-verified: `src/farmbench/tools/registry/advanced-systems.ts:156-165`, `foundation.ts:897-990` (DRL-09) |
| External-labour gate | `hire_contractor` is hidden by `availableToolsForState` when `externalLaborAllowed` is false, and the dispatcher rejects it with `EXTERNAL_LABOR_DISABLED` | source-verified: `src/farmbench/tools/registry.ts:971-973`, `src/farmbench/engine/labour-management.ts:154-156`, `src/farmbench/runner/dispatcher.ts:1116-1127` |
| Not an alias of `plant` | separate service ids, separate pool entries, separate bookings; both resolve to the `plant` operation | source-verified: `contractor-capacity.ts:20-100`, `hire-contractor.ts:776-786` |

## Notes

- The service is discoverable through two read tools plus `get_shared_market`, and it is booked through one tool. No placeholder or shadow registration was found.
- `get_machinery_status` publishes eight weeks of quotes per service including booked share, remaining capacity, available crew-days, quoted rate and the next week with capacity (`machinery.ts:459-512`).
- `drill` is not collapsed into `plant`: different base rate (2,800 vs 3,200), different pool (20 vs 30) and different service id on the booking item, even though both consume the `plant` operation.
