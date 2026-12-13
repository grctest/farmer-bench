# Stage 1 - Identity, service id and discovery

**Claim under test:** `combine_harvest` is exactly one provider-visible service with the published display name, base rate, peak week, spread and pool; discovery surfaces agree; and the hire tool disappears when external labour is disabled.

**Verdict: Fully functional.** One Low schema-drift finding (`CH-07`).

## Evidence matrix

| Aspect | Source symbol (file:line) | Evidence class | Result |
|---|---|---|---|
| Service id is `combine_harvest` | `src/farmbench/engine/contractor-capacity.ts:20-42` (`ContractorService`, `CONTRACTOR_SERVICE_IDS`) | source-verified | Pass - listed once |
| Display name | `src/farmbench/engine/contractor-capacity.ts:45-57`; `src/farmbench/tools/registry/machinery.ts:426-436` | source-verified | Pass - "Custom combine harvest"; two copies of the same map (Low drift, `CH-07` adjacent) |
| Base rate 3,500c | `src/farmbench/engine/contractor-capacity.ts:60-70`; read at `:330` | source-verified | Pass |
| Peak week 30 | `src/farmbench/engine/contractor-capacity.ts:73-83`; read at `:162` | source-verified | Pass |
| Spread 3 weeks | `src/farmbench/engine/contractor-capacity.ts:86`; read at `:162` | source-verified | Pass |
| Pool 24 crew-days | `src/farmbench/engine/contractor-capacity.ts:89-99`; read at `:140-141` | source-verified | Pass |
| Operation `harvest` | `src/farmbench/tools/registry/machinery/hire-contractor.ts:776-787` (`opMap`) | source-verified | Pass |
| `hire_contractor` exposed once | `src/farmbench/tools/registry/machinery/hire-contractor.ts:190-1193`; `src/farmbench/tools/registry/machinery.ts:1990,2058`; `src/farmbench/tools/registry.ts:73-74` | source-verified | Pass - single registry entry |
| `get_contractor_market` exposed once | `src/farmbench/tools/registry/machinery.ts:1954-1989,2053-2055` | source-verified | Pass |
| `get_machinery_status` publishes 8 weeks | `src/farmbench/tools/registry/machinery.ts:660,676-682`; `contractorMarketView` `:459-509` | source-verified | Pass - `weekCount` 8 |
| Shared market exposes `contractorSource` | `src/farmbench/tools/registry/foundation.ts:897-989` (`sharedMarketReport`) | source-verified | Pass - `npc_arena` when competitors exist, else `seeded_regional_market` |
| Hidden when external labour disallowed | `src/farmbench/tools/registry/machinery/hire-contractor.ts:197`; `src/farmbench/tools/registry.ts:971-973`; `src/farmbench/runner/dispatcher.ts:1118-1128` | source-verified | Pass - filtered in `availableToolsForState` and refused by the dispatcher |
| Exported schema admits handler args | `src/farmbench/tools/input-schema-fallbacks.ts` (`fallbackArgKeysFor`, `CONTRACTOR_BOOKING_HANDLER_ARG_KEYS` `:1388-1408`); handler reads `:863-868` | source-verified | Partial - bare `header` alias read but not admitted (`CH-07`) |

## Trace

- **Public tool/action.** `hire_contractor` (action `hire_contractor`, domain `machinery`, phase `M/A/E`) and the read-only `get_contractor_market` (phase `*`). `get_machinery_status` also carries the market.
- **Registration and availability.** `hireContractorToolEntry` is one `OrderedToolDefinition` at order 72 in `machineryToolEntries`; `available` is `externalLaborAllowed`, and `availableToolsForState` applies the same predicate a second time. `get_contractor_market` has no state predicate.
- **Handler.** `hireContractorToolEntry.tool.invoke` validates the service against a local nine-entry list, then routes booked windows (`bookOnly`/`startDay`) or immediate work.
- **Engine mutation.** None in this stage; discovery is read-only.
- **Persisted state and invariants.** `assertScheduledItems` (`src/farmbench/engine/state/invariants-extra.ts:737-765`) accepts a booking only when `productId` is in `CONTRACTOR_SERVICE_IDS`, the field exists, and cost/quantity are positive safe integers.
- **Observation and alerts.** `get_contractor_market` publishes eight weeks per service, the contractor score and the 25% term; `get_machinery_status` publishes the same eight-week market for all nine services plus `nextAvailableWeek`.
- **Ledger/NAV.** None.
- **Evidence class.** Source-verified; no runtime probe.

## Findings

- `CH-07` (Low): the handler accepts `header` as a third alias for `headerId`, but the generated schema only admits `headerId`/`header_id` (both in the common key set). No stage depends on the alias because the header itself is optional.
