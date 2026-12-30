# Stage 13 — Deadline observability and negotiation recovery

## Scope

Notice and renewal dates and the 14-day offer expiry are published through `buildObservation` with a
specific rejection code when missed; a lapsed offer can be reopened rather than silently lost; the
35% relationship weight and 8% reservation spread produce a bounded outcome both sides accept; an
unanswered rent call is recoverable through a public tool.

## Evidence matrix

| Gate | Detail | Evidence class | Result |
|---|---|---|---|
| Exposed — lease deadlines | `namedDeadlines` pushes `lease:<id>:notice` (`give_lease_notice`) and `lease:<id>:renewal` (`get_lease_status`) at `lease.noticeDay`/`lease.renewalDay` (185) | source-verified | pass |
| Exposed — negotiation expiry | `namedDeadlines` pushes `negotiation:<id>:expiry` for `status === 'open'` sessions with `enablingTool: 'get_negotiation_status'` | source-verified | pass |
| Exposed — renegotiation deadline | pending `RentRenegotiationState` carries `decisionDueYearIndex/Day = rentRenegotiationDeadline(+14)` and `enablingTool: 'decide_rent_renegotiation'` in the request response | source-verified | pass (tool blocked LL-C1) |
| Executed — deadline enforcement | `submitNegotiationOffer` → `EXPIRED` on offer after window; `expireNegotiationSessions` on Night; `expireRentRenegotiations` on Night and in `decideRentRenegotiationForState` | source-verified | pass |
| Rejection codes | `EXPIRED` (offer/settle), `REFUSED` (rounds), `NOT_ACCEPTABLE` (below renegotiation floor), `ALREADY_DECIDED` (already answered) | source-verified | `ALREADY_DECIDED` returned for a swept-expired request instead of `EXPIRED` (LL-M9) |
| Recovery — negotiation | `reopen_negotiation` (leases.ts, phase M/A/E) → `reopenNegotiationSession`; re-seeds reservation from reopen day; refuses a `note:'settled'` session | source-verified | pass |
| Recovery — rent call | `request_rent_renegotiation` can be re-requested after expiry; `decide_rent_renegotiation` is the answer path but is dispatcher-blocked | source-verified | **fail (LL-C1)** |
| Bounded outcome | relationship factor clamped 0.5..1.5; spread 8% × factor ∈ [4%, 12%] of fair; opening concession 1% × factor; acceptance tolerance ~2% | source-verified | pass |
| Observable — notice content | `RENT_RENEGOTIATION_EXPIRED`, `NEGOTIATION_EXPIRED` notices emitted at expiry; `LEASE_RENEWAL` notice includes missed-notice guidance | source-verified | pass |

## Complete trace

- `buildObservation` → `namedDeadlines(state, clock)` (deadlines include lease/negotiation).
- `financial-lifecycle.ts` → `expireNegotiationSessions` → `NOTICE-NEGOTIATION-EXPIRED-<id>`
  (`reopen_negotiation restores the same session id`); `expireRentRenegotiations` →
  `NOTICE-RENEGOTIATION-EXPIRED-<id>`.
- `reopen_negotiation` → `reopenNegotiationSession` → session `status:'open'`, new expiry.
- `decideRentRenegotiationForState` → checks `expireRentRenegotiations([request], …)` → `EXPIRED`
  (if sweep has not already marked it) / `ALREADY_DECIDED` (if swept).

## Findings

- LL-C1: the rent-call recovery path is unreachable through the dispatcher.
- LL-M9: an expired pending request that has been swept returns `ALREADY_DECIDED` not `EXPIRED`.
- LL-H2: the opening lease's published notice deadline has no consequence when missed.

## Status

**Partially functional** — deadlines are published and enforced in the engine, negotiation expiry
is coded with a recoverable reopen, and the band is bounded; the rent-call decision/recovery and
the opening lease deadline have gaps. Evidence: source-verified.
