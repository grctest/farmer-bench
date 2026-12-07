# Stage 7 — Profit

Does a fixed-seed 365-day year reward timing sales around weather and punish missed pickups, or is the weather cosmetic?

## What works

- **Weather is consequential, not cosmetic.** Because `processorPickupOutcome` forces a miss at `precip >= 28` or `tMax >= 35` and otherwise scales miss probability with severity, a fixed-seed year will contain real pickup misses whose cash is cut 10–20% and delayed three days. Timing a sale so the pickup lands on a dry, cool day genuinely protects revenue.
- **Misses compound.** Each miss also adjusts reputation, which feeds future channel pricing, so ignoring weather is punished beyond the single penalty.
- **Determinism makes the comparison fair.** All draws are stream-addressed (`uniform(seed, 'livestock', ...)`, `'predation'`, market streams), so two agents with the same seed and different sale timing see the same weather and differ only by their decisions.

## What is broken or missing for an AI agent

- **The reward is blunted by the accounting leak.** Because the penalty is never posted as a loss (stage 4), end-of-year P&L understates the cost of missed pickups; the agent's score/NAV may not fully reflect the damage even though cash does. (Medium.)
- **Perfect pickup-risk foresight trivializes timing.** With the oracle readout (stage 1), a competent agent can always avoid forced misses, so the "reward timing" test measures whether the agent reads a field, not whether it plans under uncertainty.
- **No repeated-pickup cascade model.** A three-day delay does not itself raise the risk of the next pickup; each pickup is evaluated independently. Real logistics backlogs would compound.

## Conclusion

The loop is live and the profit signal points the right way. Recommended verification: run `--seed 1` for 365 days with (a) sales always booked 14 days out, (b) sales booked only when `processorPickupRisk === 'low'`, and (c) sales deliberately booked into a forced-miss window, then compare cash, receivables and NAV. Expect (b) > (a) > (c) on cash; expect the receivables gap from stage 4 to grow in (c).

## Key references

- `lat.md/events-markets.md#Markets and prices`, `lat.md/weather.md#Seed and rate authority`
- `src/farmbench/engine/livestock-health.ts#processorPickupOutcome`
- `src/farmbench/engine/livestock.ts` (Night block, reputation)
- `src/farmbench/engine/market-system.ts#settleDueProcessing`
