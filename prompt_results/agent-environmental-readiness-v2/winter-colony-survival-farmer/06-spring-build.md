# Stage 6 - Spring build

## What works (source-verified)

- Survivors carry `springSurvivors` and keep their colonies; population and queen state persist, and spring nectar flow and pollination contracts read the surviving colonies (`activePollinationContractColonyIds`, `effectiveHives`).
- Splitting is possible from survivors (`manage_bees split` under `splitGate`: queenright, population >= 10,000, health >= 50, outside withdrawal, >= 5 kg syrup, enough season).
- Contracts that named removed colonies are cancelled with deposit reversal notices.

## Gaps for an agent

- Spring colony strength is not summarized as a planning number (e.g., "expected splits this spring"), and the split gate reasons are only visible on a failed attempt (Low).
- The survivor count is stored but not shown before the event (Low).

## Verdict

**Functional**: surviving colonies drive spring honey and contracts.
