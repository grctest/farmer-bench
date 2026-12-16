# Stage 1 - Exposed

**Gate:** exactly one registry entry; correct phase/domain; provider-visible; exported schema admits every handler action, argument, alias and required alternative; no placeholder or shadow registration.

## Evidence matrix

| Check | Evidence | Class |
|---|---|---|
| `logistics` is a valid hire role | role list `src/farmbench/tools/registry/labor.ts:343-347` | source-verified |
| Distinct band 1700-3000 | `src/farmbench/catalog/data/labour/labour.json` | source-verified |
| Driver is a worker, not a contractor booking | `WorkerState` in `labour.workers`; contractor bookings live in `state.scheduled` kind `contractor_booking` (`src/farmbench/tools/registry/machinery/hire-contractor.ts`) | source-verified |

## Trace

- Tool: `hire_worker`
- Registry: `laborToolEntries`
- Availability: labor domain
- Mutation: `labour.workers`
- Night: `createLaborSystem`
- Observation: `get_hire_market`
- Ledger: hire cost, wages
- Symbols: `hire_worker`, `hireWorker`
- Class: source-verified

## Assessment

Pass: one role string, one band, and the hired driver is disjoint from the contractor pool.
