# Gate 03 — Progressive and bounded

Severity and deadlines mature under clamps while alerts dedupe without silently dropping critical items.

| Trace item | Evidence | Source symbol / state |
|---|---|---|
| Severity clamps | severity matures under documented bands | src/farmbench/engine/observe-alerts.ts#domainObservationAlerts |
| Deadline naming | deadlines named per alert | src/farmbench/engine/observe-alerts.ts#namedDeadlines |
| Dedup by id | repeat notices collapse by unique id | src/farmbench/core/ids.ts#uniqueNoticeId |
| Alert ranking | busiest days rank critical first | src/farmbench/providers/prompt.ts#selectPromptAlerts |
| Floor survival | deadline floor survives truncation | src/farmbench/providers/prompt.ts#truncatePromptToFloor |
| Result bounding | large results front critical previews | src/farmbench/runner/dispatcher-transcript.ts#boundToolResultData |
| Preview cap | critical preview capped at 1200 chars | src/farmbench/runner/limits.ts#MAX_CRITICAL_RESULT_PREVIEW_CHARS |
| Byte estimate | result size estimated before bounding | src/farmbench/runner/dispatcher-transcript.ts#estimateJsonBytes |
| Rejection codes | domain refusals stay retryable | src/farmbench/tools/tool-codes.ts#DOMAIN_REJECTION_CODES |
| Canonical codes | codes canonicalized before handling | src/farmbench/tools/tool-codes.ts#canonicalToolCode |

Verdict: Pass

Evidence class: source-verified
