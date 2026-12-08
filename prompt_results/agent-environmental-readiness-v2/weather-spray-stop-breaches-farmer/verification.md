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

## Enhancement pass

Re-verified against current source (read-only; no bash, tests, dispatcher probe or model provider was run; runtime not re-probed):

- FB53-M1: `sprayRainWashoffFactor` is defined at `crop-interventions.ts:304` with no caller; `rainfastMet` (`application-constraints.ts:295`) is consulted only pre-spray at `:540` and `:1499`. Confirmed.
- FB53-L1: `applySprayTicketDriftTerm` (`spray-ticket-terms.ts:188`) has no caller; `crop-operations.ts:1163` calls `sprayTicketDriftMultiplier` (`:169`) directly. Confirmed.
- FB53-L2: `get_spray_stop_status` compares against `state.clock.day` (`observability.ts:2801`); settled breach uses `completedClock.day` (`crop-operations.ts:1173`). Confirmed.
- FB53-L3: `strictStopRuleBreach` requires `strictTicketPolicy === true` (`scheduler/index.ts:635`); stamped at `registry-work-orders.ts:160` from `:2138`. Confirmed.
- NEW-01: `sprayTicketReworkHours` (`:222`) and `sprayTicketsForAudit` (`:352`) have no callers and are not in the public barrels.

What could not be re-verified: the season-level profit delta and whether a full year is profitable under this lens (no runtime probe). No stage document contained a now-wrong material claim, so stages were left unchanged.

Queries used this pass: `sprayRainWashoffFactor|rainfastMet`, `applySprayTicketDriftTerm|sprayTicketDriftMultiplier`, `strictStopRuleBreach|pauseOnStopRuleBreach|strictTicketPolicy`, `priceSprayStopBreach|weatherForSprayStop|sprayStopBreach`, `sprayTicketReworkHours|sprayTicketsForAudit|sprayTicketCompleteness`, `driftDepositionFactor\(` over `src/farmbench`.

Evidence-class summary: source-verified 5 findings; committed-artifact 0; runtime-probed 0; historical 0.
