# Stage 5 - Health and biosecurity

| Gate | Evidence | Class | Verdict |
|---|---|---|---|
| Exposed | treat/vaccinate; `callVetLivestock` | source-verified | pass |
| Reachable | `recordTreatment`; `withdrawalTicksRemaining` gates sale | source-verified | pass |
| Executed | `advanceHerdDisease`; `herdWelfare` index | source-verified | pass |
| Effective | `giveColostrum` within `COLOSTRUM_WINDOW_DAYS`; colostrum status closes when the birth stamp is ahead of the clock | source-verified | pass |
| Observable | Clinical-sickness flag; sale-gate codes | source-verified | pass |
| Settled | Vet fee from freshly posted ledger | historical | unproven |

**Verdict.** Partial: the colostrum window and withdrawal gates are live at source; dystocia assistance and vet settlement were not re-probed.
