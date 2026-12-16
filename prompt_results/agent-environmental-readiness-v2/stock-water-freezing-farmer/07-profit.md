# Stage 7 - Profit

## Assessment

- Frozen water has real economics: reduced drinkable share, thirst tiers, condition drift, mortality and blocked rotation. Heaters are a one-time cost; planning reserves and rotating off frozen paddocks avoids losses. All settle in the herd and ledger paths (source-verified stages 2-6).
- The agent's edge is pre-freeze investment. The tools exist, but the alerts fire after the freeze is recorded and the rotation read can silently assume 10 C, so the agent must know the weather itself.
- No fixed-seed 365-day run was executed. Reference seeds are unprofitable (`docs/reference/scripted-year-baseline.json`) - committed-artifact.

## Assessment of the edge

The mechanic is live and consequential. A forecast-driven freeze alert and a state-derived rotation temperature are the cheap fixes that make the decision reward-consistent.
