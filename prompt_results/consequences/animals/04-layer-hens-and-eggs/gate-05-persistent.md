# Gate 5 - Persistent

**Verdict: Pass.** Health, shell quality, litter, uncollected units, collection stamps, disease, quarantine, molt/light state and depopulation history survive tick, phase and year boundaries.

## Trace tuple

| Element | Evidence |
|---|---|
| Public tool/action and schema | Consequence-producing action, then day 365 rollover |
| Registration/availability predicate | `advancePhase` (`clock.ts:107-137`) |
| Handler | No rollover handler touches livestock |
| Engine mutation | Per-tick/per-night changes only |
| Scheduler/Night caller | Tick each phase |
| Persisted state | `healthPct`, `poultryCycle.batches[].shellQualityPct/photoperiodHours/molt*`, `speciesDetail.litterConditionPct/eggsCollectedDozens`, `floorEgg*`, `productUnits`, `disease`, `quarantineUntilDay`, `vaccinations`, `treatments`, `movements` |
| Observation/alert | Same alerts after rollover |
| Recovery action | Treatment, chores, molt, cull |
| Buyer/disposal gate | Absolute tick/day clocks |
| Ledger/NAV settlement | Ledger and once-keys persist |
| Exact source symbol | `advancePhase` (`clock.ts:107`), `advanceHerdDisease` (`livestock-disease.ts:210-271`) |
| Evidence class | source-verified |

## Year-boundary assertions

- `advancePhase` changes only the clock; nothing resets layer health, shell quality, litter, uncollected units, collection stamps, disease, quarantine, molt/light state or depopulation history (source-verified).
- Disease persists until `daysRemaining` reaches zero (`livestock-disease.ts:212,256-271`); quarantine uses `quarantineUntilDay` absolute ordinals.
- Withdrawal is absolute ticks (`withdrawalTicksRemaining`).
- Egg grade is monotone on the lot and never upgraded by a new year; a `contaminated` stamp stays quarantined until the lot is disposed.
- A new lay year cannot convert a refused/contaminated lot into premium output: the lot is a distinct inventory row and the consumption gate reads its persisted grade.
- `resetColostrumForYear` only clears neonatal counters at the next birth; it never heals an adult hen (`livestock-nutrition.ts:393-431`).
