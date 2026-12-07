# Stage: rent renegotiation

Design intent: `lat.md/land-water.md#Leases` says `renegotiateLeaseRent` is bounded and that a pending request expires after its published deadline.

## Evidence matrix

| Gate | Status | Evidence |
| --- | --- | --- |
| Exposed | Yes | `request_rent_renegotiation` (`src/farmbench/tools/registry/land-auctions.ts:602`), `decide_rent_renegotiation` (`:708`). |
| Reachable | Yes | phase `M/A/E`. |
| Executed | Yes | request appends a `RentRenegotiationState` with a deadline (`:670-690`). |
| Effective | Yes | decision applies the engine-priced rent to agreement + parcel (`src/farmbench/engine/lease-engine.ts:1774-1794`). |
| Observable/recoverable | Yes | codes `UNKNOWN_REQUEST`, `ALREADY_DECIDED`, `EXPIRED`, `LEASE_UNAVAILABLE`, `NOT_ACCEPTABLE` (`:1661-1667`). |
| Settled/durable | Yes | Night expiry sweep closes pending requests (`src/farmbench/engine/financial-lifecycle.ts:342-378`; `src/farmbench/engine/lease-engine.ts:1644-1658`). |
| Repeatable/economical | Yes | per-request id and 14-day expiry (`src/farmbench/engine/lease-engine.ts:1053`). |

## Per-stage trace

- **Tool/schema:** `proposedRentCents`/`requestedAnnualRentCents` or per-acre variants are accepted (`src/farmbench/tools/registry/land-auctions.ts:634-649`).
- **Authority gate:** owner-only via `hasLeaseBindingAuthority`; a delegated manager gets `UNAUTHORIZED_BINDING` with `enablingTool: assign_report` (`src/farmbench/tools/registry/land-auctions.ts:610-623`, `:716-729`; `src/farmbench/tools/registry-types.ts:23-27`).
- **Engine pricing:** `renegotiateLeaseRent` computes fair rent from commodity cycle and landlord score, a 90% floor and a 110% ceiling. A request below the floor is refused (`BELOW_FLOOR`); above the ceiling is capped (`ABOVE_FAIR`) (`src/farmbench/engine/lease-engine.ts:996-1049`).
- **Handler:** stores the request as `pending`; the decision re-prices with current state and ignores no persisted authority (`src/farmbench/tools/registry/land-auctions.ts:654-680`).
- **Engine mutation:** acceptance writes `withLeaseAnnualRent` and updates the parcel; refusal leaves rent unchanged (`src/farmbench/engine/lease-engine.ts:1741-1794`).
- **Night caller:** `expireRentRenegotiationsForState` runs inside `leaseRentNight` before rent is touched (`src/farmbench/engine/finance/obligations-night.ts:341`).
- **Persisted state/invariants:** `RentRenegotiationState` statuses validated by `src/farmbench/engine/state/invariants-sensing-marketing-water.ts:59`, `:447-522`.
- **Observation/alert:** `RENT_RENEGOTIATION_ACCEPTED/REFUSED/EXPIRED` notices (`src/farmbench/tools/registry/land-auctions.ts:757-766`; `src/farmbench/engine/financial-lifecycle.ts:357-360`).
- **Ledger/NAV:** repriced installments feed `contractedLeaseRentCents` on the next NAV read.
- **Source symbol:** `src/farmbench/engine/lease-engine.ts#renegotiateLeaseRent`, `src/farmbench/engine/lease-engine.ts#decideRentRenegotiationForState`.
- **Evidence class:** source-verified.

## Notes

The "renegotiate upward without authority" tactic is blocked twice: the caller must be the owner, and the accepted figure is the engine's `newAnnualRentCents`, capped at 1.1x fair, not the caller's number.
