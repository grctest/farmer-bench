# Stage 3 - Record and practice duties

| Gate | Evidence | Class | Verdict |
|---|---|---|---|
| Exposed | `log_certification_record`; `certificationPracticeReady` | source-verified | pass |
| Reachable | `certificationPracticeReady` requires a low-drift spray ticket or recorded habitat work via the new predicates | source-verified | pass |
| Executed | `certificationLowDriftTicketRecorded`; `POLLINATOR_LOW_DRIFT_MIN_BUFFER_M = 15`; `certificationHabitatWorkRecorded` | source-verified | pass |
| Effective | `certificationRecordsComplete` gates the premium | source-verified | pass |
| Observable | `salesView` publishes readiness | source-verified | pass |
| Settled | Evidence-free record calls rejected | source-verified | pass |

**Verdict.** Pass at source for the practice predicates (PF-N1 resolved). PF-N2 corroboration is day-scoped, not season-scoped - a Low caveat.
