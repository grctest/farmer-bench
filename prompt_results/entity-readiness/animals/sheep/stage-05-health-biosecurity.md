# Stage 5 - Health and biosecurity

| Gate | Evidence | Class | Verdict |
|---|---|---|---|
| Exposed | treat/vaccinate; FAMACHA (`fec_test`), scrapie tag (`tag_id`), vet | source-verified | pass |
| Reachable | `recordTreatment`; `withdrawalTicksRemaining` | source-verified | pass |
| Executed | `drenchEfficacy`: 0.95 FEC-targeted rotated, 0.45 blind repeat, 0.6 blind with refugia | source-verified | pass |
| Effective | 28-day copper withdrawal blocks sales; `assessTreatmentPrecision` gates dose/route | source-verified | pass |
| Observable | Clinical-sickness flag; gate codes | source-verified | pass |
| Settled | Vet fee from posted ledger | historical | unproven |

**Verdict.** Partial: the copper withdrawal and treatment precision are live; the toxicity-to-mortality settlement was not executed.
