# Stage 7 - Profit

## Assessment

No fixed-seed 365-day run was executed (operator constraint: static audit only),
so this stage is reasoning from source and committed artifacts, not measured
profit.

- Storage quality is economically real in the engine: honey grade multipliers
  1 / 0.9 / 0.72 / 0.4 reach the lot value and the sale price, holds block cash,
  and buyer bands move the price. Weather-driven moisture, warmth and humidity do
  move the stored grade at Night (stages 3-6, source-verified).
- The agent's edge should be keeping honey cool and dry, harvesting before
  crystallization and selling graded lots. The Night path supports the model,
  but two High distortions mean the grade is only loosely tied to that skill:
  the storage clock counts calendar days since January (N3) and the first
  Night's moisture/purity defaults freeze for the season (N4).
- The agent cannot actually choose the storage climate - there is no structure,
  insulation, ventilation or cooling control (previous L2) - so "good storage"
  is not an action the agent can take.
- The profit loop itself is blocked: on an apiary-only farm `sell_product` is
  hidden (N1) and a harvested honey lot is refused as untraceable (N2). The
  committed reference baseline is unprofitable for the scripted year
  (`docs/reference/scripted-year-baseline.json`, committed-artifact) and no
  apiary-only margin artifact exists.

## Assessment of the edge

The weather-to-storage-to-price chain is live on the hive, but a honey-focused
agent cannot currently convert it into cash without a livestock domain and
test-only lot surgery. Even with the outlet fixed, the calendar storage clock
and frozen quality defaults would punish careful storage almost as much as
neglect. Fix N1-N4 (and N5 for the storage economics) before judging
profitability with a fixed-seed season run.
