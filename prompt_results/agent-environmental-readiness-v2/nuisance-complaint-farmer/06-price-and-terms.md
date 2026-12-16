# Stage 6 — Price and terms

Question: do complaints change prices, contracts or access beyond a standing number?

## What works

- **source-verified** `communityStandingMultiplier` and `communityTermsMultiplier` feed local market terms, and the apiary buyer gate reads its own band premiums; the co-op premium starts at the `friendly` band, and leaving a co-op costs standing.
- **source-verified** the environmental-quality NAV bucket carries a neighbour-standing component, so standing changes both cash terms and the end-of-run mark.
- **source-verified** direct-channel standing deltas (on-time/late/unfulfilled) and elevator window misses move buyer/counterparty standing, which prices sales.

## Gaps

- Standing's effect on *access* is mostly advisory: a hostile neighbour does not refuse to trade, and there is no lease renewal or land-access refusal tied to standing.
- The NAV bucket and the price multiplier both read standing, but at different scales (±5% price vs. signed NAV cents), so the same complaint is priced twice in different units with no reconciliation.

## Fix

- Publish the standing→NAV cents and standing→price multiplier side by side in `get_community_status`, and add one access gate (e.g. a lease renewal or auction bid refusal) at hostile standing.
