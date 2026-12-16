# Stage 4 - Effective

**Gate:** the intended production, quality, risk, compliance or economic variable changes; dependent reads and settlement consume persisted truth rather than caller labels; every sale outlet enforces the same gates.

## Evidence matrix

| Check | Evidence | Class |
|---|---|---|
| Cancellation term | `CONTRACTOR_CANCELLATION_PCT = 0.25` and `cancellationPenaltyCents` (`contractor-capacity.ts`) | source-verified |
| Reputation moves | `adjustReputation` on the contractor counterparty in the hire path (`hire-contractor.ts`) | source-verified |
| Effect | immediate use is refused and redirected to `plant_field`; seed and soil-temperature gates stay with the farmer (`hire-contractor.ts:264-268`) | source-verified |
| Settlement defers unperformed work | `settleDueContractorBookings` defers stale or unaffordable bookings with specific notices (`src/farmbench/engine/coop-system.ts:979-1010`) | source-verified |

## Trace

- Tool: `hire_contractor` + settlement
- Mutation: scheduled contractor booking, cash, field effect
- Night: `settleDueContractorBookings`
- Symbols: `CONTRACTOR_CANCELLATION_PCT`, `settleDueContractorBookings`
- Class: source-verified

## Assessment

Pass: cost, cancellation and effect are each real for this service.
