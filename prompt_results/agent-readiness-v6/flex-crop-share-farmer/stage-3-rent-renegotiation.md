# Stage 3 — Rent and renegotiation

Persona question: do day-1/day-215 installments, flex/crop-share exclusion, renegotiation offers and shortfall handling settle from persisted truth?

## Evidence matrix

| Gate | Result | Evidence |
|---|---|---|
| Exposed | Pass (source-verified) | `request_rent_renegotiation` registered (`land-auctions.ts:602`) |
| Reachable | Pass | requires an existing lease |
| Executed | Pass (source-verified) | `leaseRentNight` runs in the finance Night chain (`finance-system.ts:180`) |
| Effective | Pass (source-verified) | cash rent from `payableLeaseInstallmentCents`, structure-aware |
| Observable/recoverable | Pass | shortfall posts uncovered obligation and landlord standing notice |
| Settled/durable | Partial | per-lease-per-day shortfall marker; success posting keyed by clock day only |
| Repeatable/economical | Not verifiable | no probe |

## Trace

- **Tool/schema:** `request_rent_renegotiation` (`land-auctions.ts:602`).
- **Registration/availability:** one entry, phase `M/A/E`.
- **Handler/engine:** `renegotiateLeaseRent` (`lease-engine.ts:977`); `expireRentRenegotiationsForState` (`:1644`) closes expired requests on Night and the decision path also refuses expired requests.
- **Scheduler/Night caller:** `leaseRentNight` (`obligations-night.ts:333`) is called at `finance-system.ts:180`; it calls `expireRentRenegotiationsForState` first (`:341`).
- **Persisted state/invariants:** `payableLeaseInstallmentCents` (`lease-engine.ts:432`) returns 0 for terminated, flex or crop-share leases; installments `[1,215]` (`:41`); shortfall marker `lease_rent:<id>:<day>` (`obligations-night.ts:415`) so a day-1 shortfall cannot suppress day-215.
- **Observation/alert:** late rent adjusts landlord reputation once per lease/day (`obligations-night.ts:365-382`); `get_upcoming_obligations` aggregates rent.
- **Ledger/NAV:** balanced `rent` debit / `cash` credit for the covered amount (`obligations-night.ts:386-408`); uncovered remainder booked via `postUncoveredObligation`.
- **Source symbols:** `leaseRentNight`, `payableLeaseInstallmentCents`, `renegotiateLeaseRent`, `expireRentRenegotiationsForState`, `request_rent_renegotiation`.
- **Evidence class:** source-verified.

## Notes

The successful rent posting has no persisted once-key; correctness depends on the Night pass running at most once per clock day. That is a durability assumption rather than a proven invariant, so this stage is left "Partial" on settlement rather than "Pass". No defect was source-established here.
