# Stage 3 — Gestation

**Verdict: partially functional.** The Night clock is authoritative and consistent with the species window, but pregnancy loss is not observable.

## Evidence matrix

| Gate | Result | Evidence | Class |
|---|---|---|---|
| Exposed | pass | herd status exposes gestation day, due date, loss risk inputs |
| Reachable | pass | bred herds only | source-verified |
| Executed | pass | `advanceHerdGestation` runs only at Night from `advanceHerdForTick` (`livestock-tick.ts:783`) | source-verified |
| Effective | pass | daysBred advances one day per Night; birth at `BREEDING_WINDOWS[species].gestationDays`; loss roll from condition/health/disease/THI (`gestationLossProbability`, `livestock-breeding.ts:363`) | source-verified |
| Observable | partial | a loss returns only `breeding: open, daysBred: 0`; no notice, movement or loss counter (CW-2) | source-verified |
| Settled/durable | pass | breeding state persists; birth head is added once | source-verified |

## Trace

- Engine: `advanceGestation` (`livestock-breeding.ts:69`), `advanceHerdGestation` (240), `gestationLossProbability` (363), `thiConceptionPenalty` (350).
- Clock authority: `breeding.daysBred` at Night; the `parturition` scheduled row is `forecastOnly` and never settled.
- Persisted state: `breeding`, `head`, `lactationDay`, `litterAccumulator`, `lastFarrowing*`, `colostrum` stamps.
- Observation: calving due alert; no loss alert.
- Ledger/NAV: herd value changes with head.

## Notes

- The three clocks agree by construction: caller `gestationDays` is ignored, the scheduled row is a forecast, and `BREEDING_WINDOWS` drives `advanceGestation`.
- CW-2: the seeded loss is economically real (no newborn, no colostrum bank) but indistinguishable in the readouts from a herd that was never bred, which hides a significant reproduction failure from the agent.
