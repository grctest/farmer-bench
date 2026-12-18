# Gate 4 — Effective (refreshed)

**Gate:** the intended production, quality, risk, compliance or economic variable changes; dependent reads and settlement consume persisted truth rather than caller labels; every sale outlet enforces the same gates.

## Evidence matrix

| Check | Evidence | Class |
|---|---|---|
| Grain reaches buyer | `applyHaulWorkOrder` (`crop-haul.ts:463+`) debits storage, credits cash, mints received lot | source-verified |
| Settlement derives from lot truth | `settledLotPriceCents`, `buildSettlementTicket`, caller price ignored in `settle_elevator` | source-verified |
| Queue idle posted at both outlets | `markets-tool-sell-spot.ts:826-849`, `logistics.ts:1965-1985` | source-verified |
| Fuel debit persists | pre-flight + burn with 5 L floor (`registry-work-order-activation.ts:961-996`) | source-verified |
| Every crop weighed at 56 lb/bu | `DEFAULT_BUSHEL_WEIGHT_LB` used in all gates and observation → LOG-01 | source-verified |
| Queue wait not driver time | LOG-03; late delivery only via review → LOG-07 | source-verified |

## Trace

- Tool: haul order / `settle_elevator`; Mutation: inventory + cash; Observation: `activeLoad`, `blockedHauls`; Symbols: `DEFAULT_BUSHEL_WEIGHT_LB`, `settledLotPriceCents`, `elevatorQueueThroughput`; Class: source-verified.

## Assessment

**Partial.** See [stage-09](stage-09-duties-and-state-interactions.md), LOG-01/LOG-03/LOG-07.
