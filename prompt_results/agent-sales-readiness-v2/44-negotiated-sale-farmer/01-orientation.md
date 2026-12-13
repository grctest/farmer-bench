# Stage 1 - Orientation

Do observation and reputation reads expose the counterparty profile while
hiding the reservation price?

## What works

- `open_negotiation` resolves the counterparty profile from the catalog
  (`src/farmbench/tools/registry/advanced-systems.ts:400-410`) and returns
  `standingSource`, `relationshipScore`, `resolvedReputationKey`, the fair price
  and the public session (`:479-497`). Buyer profiles are addressed through the
  named elevator-staff contact so standing is the same authority the elevator
  outlet prices (`:428-441`; `src/farmbench/engine/buyer-standing.ts:33-37`).
- `get_negotiation_status` (`advanced-systems.ts:169`) and the offer/settle
  responses return sessions through `publicNegotiationSessions`
  (`src/farmbench/tools/registry/advanced-systems-negotiation.ts:10-51`), which
  explicitly omits `reservationPriceCents` and includes `relationshipScore`,
  `relationshipFactor`, filtered offers and `agreedPriceCents`.
- `get_market_standing` exposes counterparty standing
  (`src/farmbench/tools/registry/market-channels.ts:441-459`).
- Negotiation expiry is surfaced in observation with
  `enablingTool: get_negotiation_status`
  (`src/farmbench/engine/observe-alerts.ts:723-740`).

## What is broken or missing

- **No pre-open reserve/bid guidance.** The agent cannot see the reservation
  spread, the relationship factor's effect on it, or an expected settlement
  band before opening; only the profile fields are readable from the catalog.
- **No negotiation summary in observation** (only expiry) - no open sessions,
  last counter, or remaining rounds.
- **Fair price is not echoed for a lot subject with no market quote**; the
  open fails with `VALIDATION_ERROR` instead of pointing at a usable subject.

## How to fix

1. Publish a derived (not exact) reservation band and the relationship factor in
   the open response.
2. Add open sessions with round/expiry to observation.
3. For unlisted subjects, use the lot value per unit as the mark before failing.
