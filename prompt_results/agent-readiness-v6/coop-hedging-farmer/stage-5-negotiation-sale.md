# Stage 5: Negotiation and sale

Fixed setup: seed 42, `realism_v1`, standard diversified farm opening, 365-day horizon. Runtime: **not re-probed**.

Goal: hidden seeded reservation, bounded rounds/expiry, engine-mark price band, accepted-lot consumption, caller-price rejection.

## Evidence matrix

| Gate | Public surface | Source symbol (file:line) | Evidence | Status |
| --- | --- | --- | --- | --- |
| Exposed | `open_negotiation` | `advanced-systems.ts:327` | source-verified | pass |
| Exposed | `settle_negotiated_sale` | `advanced-systems.ts:558` | source-verified | pass |
| Executed | session creation | `createNegotiationSession` (`negotiation.ts:280`) used `advanced-systems.ts:426` | source-verified | pass |
| Executed | offer submission | `submitNegotiationOffer` (`negotiation.ts:366`) used `advanced-systems.ts:512` | source-verified | pass |
| Effective | hidden reservation | `seededReservationPriceCents` (`negotiation.ts:181`) | source-verified | pass |
| Effective | counter quotes | `counterQuoteForRound` (`negotiation.ts:256`) | source-verified | pass |
| Effective | price band | `negotiatedSalePriceWithinBand` (`negotiation.ts:116`) used `advanced-systems.ts:625` | source-verified | pass |
| Effective | subject lot | `advanced-systems.ts:601` | source-verified | **defect C-01** |
| Effective | sale quantity | `advanced-systems.ts:606-609` | source-verified | **defect C-02** |

## Per-stage trace

- **Tool/schema:** `open_negotiation` and `settle_negotiated_sale` are in the advanced-systems domain.
- **Registration/availability:** phase-gated negotiation domain.
- **Handler:** settlement requires an accepted offer and an agreed price (`advanced-systems.ts:585-593`), rejects a second settlement (`594-600`).
- **Engine mutation:** `sellSpotLot` consumes the lot once (`advanced-systems.ts:651-662`); the session is marked `settled` (`669-679`).
- **Scheduler/Night caller:** expired sessions are swept by `advanceFinancialLifecycles` (`financial-lifecycle.ts:59`).
- **Persisted state/invariants:** session offers are persisted; `assertAdvancedSystemsState` validates them.
- **Observation/alert:** `get_negotiation_status` (`advanced-systems.ts:162`) exposes the session.
- **Ledger/NAV:** revenue posts to cash; buyer reputation is recorded (`advanced-systems.ts:663`).
- **Source symbol:** `negotiatedSalePriceWithinBand` (`negotiation.ts:116`).
- **Evidence class:** source-verified.

## Result

The hidden reservation and the price band cannot be replaced by caller price. However, the settlement's subject lot and quantity are not fully bound to the accepted offer (C-01, C-02).
