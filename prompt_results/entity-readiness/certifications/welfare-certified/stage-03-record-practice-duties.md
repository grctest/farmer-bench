# Stage 3 - Record and practice duties

| Gate | Evidence | Class | Verdict |
|---|---|---|---|
| Exposed | `log_certification_record`; `recordWelfareReputation` | source-verified | pass |
| Reachable | Evidence corroborated before a record counts | source-verified | pass |
| Executed | `send_to_processing` calls `recordWelfareReputation` with the state-derived welfare score | source-verified | pass |
| Effective | Processor standing moves; records gate the premium (`certificationRecordsComplete`) | source-verified | pass |
| Observable | `salesView` publishes recordsComplete | source-verified | pass |
| Settled | Missing record withholds premium | source-verified | pass |

**Verdict.** Partial: standing movement is live; its magnitude was not re-probed.
