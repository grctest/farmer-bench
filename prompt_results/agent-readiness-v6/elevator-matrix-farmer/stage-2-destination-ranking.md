# Stage 2 — Destination ranking

`get_elevator_matrix` (`*`) for a real lot or crop/quantity; buyer eligibility, basis/premium, moisture disposition, drying/shrink, freight, shared receiving capacity, competitor bookings, rank arithmetic.

## Evidence matrix

| Gate | Result | Evidence |
|---|---|---|
| Exposed | pass | `logistics.ts:799`, action `preview_haul_destinations` |
| Reachable | pass | accepts `lotId` or `cropId` + bushels |
| Executed | pass | `rankHaulDestinations` (`logistics.ts:442`) called at `:840` |
| Effective | pass | `destinationRealizedPriceCents` (`elevator.ts:1307`) called at `:854`; ticket from `buildSettlementTicket` (`:866`) |
| Observable/recoverable | partial | unknown `dest` silently falls back to the top rank (`:847-851`) |
| Settled/durable | n/a | preview only |
| Repeatable/economical | not re-probed | no runtime |

## Trace

- Tool/schema: read-only matrix.
- Registration/availability: one entry.
- Handler: `getElevatorMatrix` (`logistics.ts:796`).
- Engine mutation: none.
- Scheduler/Night caller: none.
- Persisted state/invariants: reads market, scheduled, inventory.
- Observation/alert: `rankedBuyerId`, `rankingBypassed`, `destinations[]` with `netRevenueCents`, `premiumCentsPerBu`, `basisCentsPerBu`, `discountCents`, `dryingCents`, `transportCostCents`, `queueWaitHours`, `acceptedTodayBu`, `deferredBu`, `remainingCapacityBu` (`:907-925`).
- Ledger/NAV: none (preview).
- Source symbols: `rankHaulDestinations` `logistics.ts:442`; `destinationRealizedPriceCents` `elevator.ts:1307`.
- Evidence class: source-verified.

The caller cannot inject basis/premium: the matrix derives them from the ranked offer, and `moisturePct` supplied by the caller is only echoed as an ignored arg (`:882-885`).

Verdict: **Partially functional** (ranking works; unknown-destination handling is misleading, see P30-01).
