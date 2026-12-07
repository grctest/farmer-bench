# Verification — weather spray-stop breaches

Fixed setup: seed 42, current ruleset, opening scenario "standard diversified farm", horizon 365 days. Runtime **not re-probed**: no dispatcher, model provider or `bun test` was invoked (none authorized). No source, test, catalog, config or `lat.md` file was modified.

## What was verified (source-verified)

- `weatherForSprayStop` and `sprayStopBreach` exist and are used by the scheduler and the observability tool.
- `priceSprayStopBreach` is called from the live spray completion path and posts a real ledger debit plus a violation and a drift complaint.
- `driftDepositionFactor` has four live callers and consumes real geometry.
- `rainfastMet` gates the pre-spray label check.
- `get_spray_stop_status` is registered and read-only.

## What was not verified

- No runtime probe, so no stage is `runtime-probed`. A dispatcher path succeeding is not proven; only that source arithmetic and wiring make it reachable.
- The size of the season-level profit delta from obeying vs breaching.
- Whether a full year is profitable under this lens (the committed scripted baseline is unprofitable on seeds 1–3, but that driver is not the spray lens).

## Queries used

- `priceSprayStopBreach|applySprayTicketDriftTerm|weatherForSprayStop|sprayStopBreach|sprayTicketReworkHours|sprayTicketDriftMultiplier` over `src/farmbench`
- `sprayRainWashoffFactor|getSprayStopStatus|sprayDriftExposureFromGeometry` over `src/farmbench` (found washoff definition only)
- `strictStopRuleBreach|pauseOnStopRuleBreach|strictTicketPolicy|recordSprayStopBreachViolations`
- `rainfastMet|rainfast` scoped to `application-constraints.ts`
- `driftDepositionFactor` scoped to `weather.ts`

## Evidence summary

| Claim | Class |
|---|---|
| Stop comparison is real and day-seeded | source-verified |
| Breach posts cash + violation + complaint | source-verified |
| Mid-job pause exists under strict policy | source-verified |
| Post-spray washoff helper is uncalled | source-verified |
| Season profit delta | not re-probed |

## Notes on stale references

All symbols named by the prompt resolved in current `src/`. `applySprayTicketDriftTerm` exists but is uncalled; `sprayRainWashoffFactor` exists but is uncalled. Neither is a stale path, but both are dead in the live loop.
