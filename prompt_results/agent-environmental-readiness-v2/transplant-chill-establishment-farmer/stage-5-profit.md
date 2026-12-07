# Stage 5 — Profit

Does a fixed-seed cold night show a real yield and cash loss versus a warm
counterfactual?

## Evidence matrix

| Capability | Status | Source | Evidence class |
| --- | --- | --- | --- |
| Chill reduces establishment | Yes (coarse) | `transplants.ts:342-351,390-412` | source-verified |
| Reduced establishment lowers yield | Yes | `crop-completion.ts:930-934`, `yield.ts:17-23` | source-verified |
| Yield lowers cash/NAV | Yes | `crop-valuation.ts:60,93`, `scoring.ts#computeNav` | source-verified |
| Fixed-seed cold-vs-warm counterfactual | Not found | repo-wide | source-verified (absence) |
| Runtime-probed comparison | Not run | fixed setup | not re-probed |

## Per-stage trace

- **Tool/schema:** planting + sale tools.
- **Registration/availability:** core.
- **Handler:** `useTransplantBatch` → `yieldPotential`.
- **Engine mutation:** population, yield potential, lot value.
- **Scheduler/Night caller:** planting settlement, market Night.
- **Persisted state/invariants:** bounded factors.
- **Observation/alert:** field view.
- **Ledger/NAV:** `computeNav` (`src/farmbench/engine/scoring.ts`).
- **Source symbol:** `transplantWeatherFactor` (`transplants.ts:342`).
- **Evidence class:** source-verified path; economics not re-probed.

## Assessment

The path from cold night to lower yield to lower NAV exists. The magnitude
cannot be shown without running paired seeded seasons. Verdict: not verifiable.
FB-TC-03.
