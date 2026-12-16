# Stage 7 - Profit

## Assessment

- Storage quality is economically real: grade multipliers 1/0.9/0.72/0.4, storage cost, and holds all settle to cash. Weather-driven moisture and warmth really move grade at Night (source-verified stages 3-6).
- The agent's edge is keeping honey cool and dry and selling before crystallization. The Night path supports it; the on-demand `dry_storage` tool undermines it by letting the agent set the climate and regrade every lot.
- No fixed-seed 365-day run was executed. The prompt's note says a profitable storage lens exists now; reference seeds are unprofitable (`docs/reference/scripted-year-baseline.json`) - committed-artifact.

## Assessment of the edge

The weather-to-storage-to-price chain is live. Closing the caller-climate hole and the phantom hold read would make grade a trustworthy settlement signal.
