# Stage 7 - Profit

## Assessment

- A stacked campaign is economically large: overlapping hazards amplify losses (bounded 2x), incidents charge daily until contained, and the replant squeeze forces a priced decision. All settle in the ordinary ledger and stand paths (source-verified stages 3-6).
- The agent's edge is prioritisation under stacking: contain the highest-loss incident first, keep the replant window viable, and avoid arming a campaign you cannot respond to.
- The mechanics are sound but the information is compromised: severity is coarsened before pricing, the compound factor can be stale, and arming in the past silently wastes the retainer. No fixed-seed 365-day run was executed; reference seeds are unprofitable (`docs/reference/scripted-year-baseline.json`) - committed-artifact.

## Assessment of the edge

Response is rewarded (losses exceed action costs), but the campaign is opt-in and the compounding signal is partially cosmetic due to the first-active read and label severity. Fixing those makes the campaign a real strategy rather than a scripted stress test.
