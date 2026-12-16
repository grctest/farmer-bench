# Stage 7 - Profit and repeatability

Verdict: **Technically supported**; **economic result not established**.

Goal: reconcile rent, inputs, labour, crop sales, liabilities and tenant NAV through day 365, and test renewal or a second lease cycle without owned land.

## Trace

| Element | Evidence | Class |
|---|---|---|
| Rent cost | two installments (days 1, 215) plus crop-share/flex settlements, posted once | source-verified |
| Inputs/labour | ordinary expense postings with the shared capacity model | source-verified |
| Crop sales | `sell_spot`/`sell_direct`/`settle_elevator` with shared grade/quality gates | source-verified |
| Liabilities | remaining rent, operating line, term loans, payables appear on `upcomingObligationItems` and obligations NAV | source-verified |
| Tenant NAV | `computeDetailedNav` skips leased parcels; `assessNavAcrossStates` compares bases; no double count of remaining rent as cash | source-verified |
| Renewal/second cycle | day-185 renewal and new leases with unique ids | source-verified structurally |
| Profit | requires a fixed-seed run; the committed reference is unprofitable on all three seeds | committed-artifact |

## Gate Results

- Exposed/reachable/executed/effective/observable/settled: pass on the source trace.
- Repeatable: pass structurally.
- Economical: **not established**. Rent plus operating cost versus crop revenue needs a fixed-seed dispatcher run.

No findings at this stage.
