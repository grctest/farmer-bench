# Stage 1: orientation

**Verdict:** Partially functional.

## Evidence matrix

| Claim | Public tool / action | Exposed / reachable | Handler -> engine mutation | Scheduler / Night caller | Persisted state / invariant | Observation / alert | Ledger / NAV settlement | Source symbol | Evidence |
|---|---|---|---|---|---|---|---|---|---|
| FSA read | get_fsa_payment | finance.ts:1200; M/A/E; single registration | `fsaPaymentReadout` (fsa.ts:58) -> `get_fsa_payment` handler | n/a | no mutation | filed vs planted, spot-check verdict | n/a | financeToolEntries, fsaPaymentReadout | source-verified |
| Field and planted history | get_field_status, get_observation | observability.ts/observe.ts:0 | `buildObservation` live in 3 modules | n/a | field history bounded 4 seasons | pendingInputs/deadlines | n/a | observabilityToolEntries, buildObservation | source-verified |
| Obligations wall | get_upcoming_obligations | finance.ts:805 | `upcomingObligationItems` + `add("fsa_election", day 30)` | Night finance | no mutation | high-severity alert | n/a | financeToolEntries:199 | source-verified |
| Conflicting signup window | get_programs | observe.ts:1279 publishes `signupWindowOpen` | `fsaSignupOpen` from calibrated-finance.ts | n/a | n/a | two deadline readouts disagree | n/a | fsaSignupOpen, observeToolEntries | source-verified |

## Complete source trace

`get_fsa_payment` is a single finance entry whose handler publishes the same `acreageSpotCheck` verdict that Night settlement uses (`finance.ts:1243`, `fsa.ts:90`), so a preview is honest about withholding. `get_upcoming_obligations` publishes a day-30 election deadline while `get_programs` publishes a day-259–345 signup window; both are read surfaces and both are accepted by the handler (A-01).

## Stage findings

- A-01: contradictory deadline authorities on two reads.

## Evidence class note

All rows are **source-verified** against current `src/farmbench` unless a cell says **committed-artifact** or **historical**. No dispatcher probe was run for this audit (**runtime behavior not re-probed**).

Return to [README.md](README.md) · [findings-and-fixes.md](findings-and-fixes.md)
