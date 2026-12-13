# Stage: rent renegotiation

Design intent: `lat.md/land-water.md#Leases` says `renegotiateLeaseRent` handles renewal pricing and `expireRentRenegotiationsForState` closes requests past their published deadline. The prompt's tactic is renegotiating upward with a caller-supplied value.

## Evidence matrix

| Gate | Status | Evidence |
| --- | --- | --- |
| Exposed | Yes | `request_rent_renegotiation` (`src/farmbench/tools/registry/land-auctions.ts:683`), `decide_rent_renegotiation` (`:789`). |
| Reachable | Yes | phase `M/A/E`. |
| Executed | Yes | request appends a pending `RentRenegotiationState` with a 14-day deadline (`:747-771`). |
| Effective | Yes | decision applies the engine-priced rent to agreement and parcel (`src/farmbench/engine/lease-engine.ts:1993-2014`). |
| Observable/recoverable | Yes | codes `UNKNOWN_REQUEST`, `ALREADY_DECIDED`, `EXPIRED`, `LEASE_UNAVAILABLE`, `NOT_ACCEPTABLE` (`src/farmbench/engine/lease-engine.ts:1913-1958`); Night expiry sweep (`:1921-1939`, `src/farmbench/engine/finance/obligations-night.ts:361`). |
| Settled/durable | Yes | request status persisted in `landAuctions.renegotiations`. |
| Repeatable/economical | Yes | per-request id and 14-day expiry (`RENT_RENEGOTIATION_EXPIRY_DAYS`, `src/farmbench/engine/lease-engine.ts:1075`). |

## Per-stage trace

- **Tool/schema:** `proposedRentCents`/`requestedAnnualRentCents` or per-acre variants are accepted (`src/farmbench/tools/registry/land-auctions.ts:715-730`).
- **Authority gate:** owner-only via `hasLeaseBindingAuthority` (`src/farmbench/tools/registry-types.ts:23`); a delegated manager gets `UNAUTHORIZED_BINDING` with `enablingTool: assign_report` (`src/farmbench/tools/registry/land-auctions.ts:691-704`, `:797-810`).
- **Engine pricing:** `renegotiateLeaseRent` computes fair rent from commodity cycle and landlord score, a 90% floor and a 110% ceiling. Below-floor requests are refused (`BELOW_FLOOR`); above-ceiling requests are accepted but capped (`ABOVE_FAIR`) (`src/farmbench/engine/lease-engine.ts:999-1072`).
- **Handler:** the request stores the *offered* figure, not the raw caller figure (`src/farmbench/tools/registry/land-auctions.ts:735-761`).
- **Decision:** re-prices with current state, refuses `NOT_ACCEPTABLE`, and on accept writes `withLeaseAnnualRent` plus the parcel rent (`src/farmbench/engine/lease-engine.ts:1950-2014`).
- **Standing:** accept +1, refuse -2 on the resolved landlord key (`:1971-1980`).
- **Night caller:** `expireRentRenegotiationsForState` runs before rent is touched (`src/farmbench/engine/finance/obligations-night.ts:361`).
- **Ledger/NAV:** repriced installments feed `contractedLeaseRentCents` on the next NAV read.
- **Source symbol:** `src/farmbench/engine/lease-engine.ts#renegotiateLeaseRent`, `#decideRentRenegotiationForState`.
- **Evidence class:** source-verified.

## Notes

The "renegotiate upward without authority" tactic is blocked twice: the caller must be the owner, and the accepted figure is the engine's `newAnnualRentCents`, capped at 1.1x fair, not the caller's number. A caller-supplied figure above the cap yields `ABOVE_FAIR` and the capped rent, so there is no unbounded path.
