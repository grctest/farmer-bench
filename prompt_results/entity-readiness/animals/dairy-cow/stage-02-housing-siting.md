# Stage 2 - Housing and siting: best and worst

| Gate | Evidence | Class | Verdict |
|---|---|---|---|
| Exposed | housing tools; parlor/tank facilities | source-verified | pass |
| Reachable | `checkHousingCapacity`; dairy collect requires a delivered parlor | source-verified | pass |
| Executed | `dairyTankTick` on `nextTankTempC`: safe max 4 C, full dump 9 C | source-verified | pass |
| Effective | Warm tank reaches the `TEMPERATURE` block through `tankDumpShare`; `bulkTankObservation` uses head-weighted temperature (`headWeightedTankTempC`) | source-verified | pass |
| Observable | `tankDumpNotice` is agent-visible | source-verified | pass |
| Settled | Bulk-tank occupancy is derived in litres from unsold milk, so a sale frees space | source-verified | pass |

**Verdict.** Partial: tank and capacity gates are live; the pre-purchase stall-cleanliness disclosure is not proven.
