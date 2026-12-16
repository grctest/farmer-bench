# Stage 5 - Health and biosecurity

| Gate | Evidence | Class | Verdict |
|---|---|---|---|
| Exposed | `manage_bees treat`, `requeen`, `split`; `get_bee_treatment_guard` | source-verified | pass |
| Reachable | Treatment guard registered at order 41 in `src/farmbench/tools/livestock/bees.ts#beesToolEntries` | source-verified | pass |
| Executed | `updateColony` grows mite load; `MITE_HEALTH_DEBIT_THRESHOLD` 0.5 gates the health debit and +1 recovery below it | source-verified | pass |
| Effective | Withdrawal blocks honey sale; contamination is recorded; split gate needs queenright, >=10,000 pop, health >= 50, >= 5 kg syrup, season room | source-verified | pass |
| Observable | `apiaryObservationProjection`; treatment guard read | source-verified | pass |
| Settled | Requeen recovery 25 days (`SPLIT_RECOVERY_DAYS`) | source-verified | pass |

**Verdict.** Partial: the mite/queen/withdrawal state machine is live at source; the 0.83/0.92 treatment efficacy and annual queen failure values are calibrated-band data, not re-probed.
