# Stage 7 - Profit

## Assessment

- Weather-driven pickup misses have real cash consequences (penalty + reschedule + late-sale discount), and the sale gate protects compliance. All settle in the ordinary ledger and herd paths (source-verified stages 2-5).
- The agent's edge is timing sales and pickups around weather. It is currently partly illusory: the risk band uses oracle weather, and the agent cannot reschedule a pickup, so the only choices are when to sell and whether to accept the pickup date.
- No fixed-seed 365-day run was executed. Reference seeds are unprofitable (`docs/reference/scripted-year-baseline.json`) - committed-artifact.

## Assessment of the edge

The logistics chain is live and consequential. Fixing the oracle peek (honest forecast) and adding reschedule/cancel would make timing a real skill rather than a draw.
