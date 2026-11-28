# Stage 3: gestation

**Verdict:** Partially functional.

## Evidence matrix

| Claim | Public tool / action | Exposed / reachable | Handler -> engine mutation | Scheduler / Night caller | Persisted state / invariant | Observation / alert | Ledger / NAV settlement | Source symbol | Evidence |
|---|---|---|---|---|---|---|---|---|---|
| `advanceHerdGestation` runs at Night | Night livestock tick | live caller in livestock-tick.ts | `daysBred` advances | Night | breeding seam | due-date alerts | n/a | livestock-breeding.ts#advanceHerdGestation | source-verified |
| Species `BREEDING_WINDOWS` is the authority | read tools / engine | `gestationDays` from window | due date derived | n/a | breeding seam | `dueInDays` | n/a | livestock-breeding.ts#advanceGestation | source-verified |
| Timed-AI parturition row is forecast-only | `get_advanced_reproduction_status` | `forecastOnly` + `dueDay` published | advisory only | Night | protocol seam | labelled forecast | n/a | observe-views.ts:2136-2144 | source-verified |
| Loss risks apply before term | Night tick | loss ordering in advance | head change | Night | herd head | n/a | n/a | livestock-tick.ts | source-verified |

## Complete source trace

The authoritative birth clock is `daysBred` advanced by `advanceHerdGestation` against `BREEDING_WINDOWS`, called from the Night livestock tick. The timed-AI `parturition` scheduled item is forecast-only; `advanceReproductionNight` resolves timed AI at the protocol AI day and never overwrites an already-bred herd. The readout now discloses `calvingDue.dueDay` with `forecastOnly` (C-02 partially closed), so an agent can distinguish the forecast from the authoritative clock.

## Stage findings

- C-02: parturition forecast-only; `daysBred` remains the birth clock.

## Evidence class note

All rows are **source-verified** against current `src/farmbench`. No dispatcher probe was run (**runtime behavior not re-probed**).

Return to [README.md](README.md) · [findings-and-fixes.md](findings-and-fixes.md)
