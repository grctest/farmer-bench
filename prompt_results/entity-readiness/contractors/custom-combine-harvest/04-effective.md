# Stage 4 - Effective

**Gate:** the intended production, quality, risk, compliance or economic variable changes; dependent reads and settlement consume persisted truth rather than caller labels; every sale outlet enforces the same gates.

## Evidence matrix

| Check | Evidence | Class |
|---|---|---|
| Cancellation term | `CONTRACTOR_CANCELLATION_PCT = 0.25` and `cancellationPenaltyCents` (`contractor-capacity.ts`) | source-verified |
| Reputation moves | `adjustReputation` on the contractor counterparty in the hire path (`hire-contractor.ts`) | source-verified |
| Effect | real harvest: needs a mature stand and completes through a synthetic `WO-CONTRACTOR-HARVEST` into `applyCropWorkOrderCompletion` (`src/farmbench/tools/registry/machinery/hire-contractor.ts:841-979`) | source-verified |
| Settlement defers unperformed work | `settleDueContractorBookings` defers stale or unaffordable bookings with specific notices (`src/farmbench/engine/coop-system.ts:979-1010`) | source-verified |

## Trace

- Tool: `hire_contractor` + settlement
- Mutation: scheduled contractor booking, cash, field effect
- Night: `settleDueContractorBookings`
- Symbols: `CONTRACTOR_CANCELLATION_PCT`, `settleDueContractorBookings`
- Class: source-verified

## Assessment

Pass: cost, cancellation and effect are each real for this service.
