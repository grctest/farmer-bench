# Stage 7 - Profit and repeatability

Verdict: **Technically supported**; **economic result not established**.

Goal: reconcile cover seed, amendment, field-work, storage and sale costs; test a second cover cycle and year-boundary persistence of multi-year amendments.

## Trace

| Element | Evidence | Class |
|---|---|---|
| Cost reconciliation | ledger postings for cover seed, amendments, field work, storage, sale; plan variance undercounts due to F22-01 | source-verified |
| Multi-year amendments | `AMENDMENT_PROFILES` durations (compost 365, biochar 730) with `untilYearIndex` persisted and `isActiveAmendment` reading the authored span (`src/farmbench/engine/soil-amendments.ts`) | source-verified |
| Second cycle | cover replant next season; amendment record caps and alerts | source-verified structurally |
| N credit no inflation | `amendmentNitrogenCreditPerTick` amortises over `persistenceDays × 4` ticks within the dated window; harvest export capped by pool | source-verified |
| Economics | provisional source-register values, no 365-day run | not established |

## Gate Results

- Exposed/reachable/executed/effective/observable/settled: pass on the trace.
- Repeatable: pass structurally, with F22-01 limiting cost attribution.
- Economical: **not established**.

No findings at this stage.
