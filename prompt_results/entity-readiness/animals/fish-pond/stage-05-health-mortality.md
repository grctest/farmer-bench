# Stage 5 — Health, mortality and biosecurity

**Verdict: Mostly functional.** Source-verified; runtime not re-probed. Finding FP-04 (no named disease model).

## Evidence matrix

| Claim | Exact source | Class |
|---|---|---|
| 0.005 daily mortality applied to persisted count | `animal-enterprises.ts:524-529` (`FISH_DAILY_MORTALITY_RATE`) | source-verified |
| Count never negative (survival floor 40%) | `animal-enterprises.ts:526-529` | source-verified |
| Mortality observable before harvest | `buildObservation`, `advanceAquacultureNight` notices | source-verified |
| No named pond disease/treatment model | `animal-enterprises.ts` (health/survival only) | source-verified |

## Full trace

- **Public tool/schema:** `get_fish_pond_status`; no treatment tool for ponds.
- **Registration/availability:** status reachable; no caller health label accepted.
- **Handler:** `advanceAquacultureNight` computes `mortality = 0.005 * (1 + stress)` (`:524`) and `survivalPct` (`:526-529`); disposal cost posted (`:558`).
- **Engine mutation:** survival/health persist; mortality removes sellable stock.
- **Scheduler/Night:** nightly via `runTick`.
- **Persisted state/invariants:** survival/health; `state/invariants.ts:104`.
- **Observation/alert:** mortality notices in `buildObservation`.
- **Ledger/NAV:** mortality disposal cost posts once; dead fish excluded from value.
- **Exact symbols:** `FISH_DAILY_MORTALITY_RATE` `animal-enterprises.ts`; `advanceAquacultureNight` `:453`.
- **Evidence class:** source-verified; no runtime probe.

## §3 checks

0.005/day applied and count bounded (pass). No caller health reset (pass). Disease failure has no durable named state beyond health/survival (FP-04, low).
