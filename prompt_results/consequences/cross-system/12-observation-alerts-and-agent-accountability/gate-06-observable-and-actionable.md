# Gate 06 — Observable and actionable

Cause, severity, ids, progression, deadline, and enabling tool are present before irreversible loss and the tool resolves; ordering and capacity risks keep this gate partial.

| Trace item | Evidence | Source symbol / state |
|---|---|---|
| Public tool/action + schema | Full-observability reads expose cause, severity, ids, and progression | `src/farmbench/tools/registry/observability.ts#observabilityToolEntries`, `src/farmbench/tools/registry/w3-read-tools.ts#w3ReadToolEntries` |
| Registration/availability predicate | Enabling tools lead the 200-name provider slice, severity-ranked | `src/farmbench/providers/prompt.ts#buildDayPrompt` (committed-artifact) |
| Handler | Arg validation keeps the advertised schema callable as hinted | `src/farmbench/runner/tool-validation.ts#validateToolArgs`, `src/farmbench/tools/registry-types.ts#normalizeToolArgKeys` |
| Engine mutation | First actionable observation names cause, ids, deadline, and enabling action | `src/farmbench/engine/observe.ts#buildObservation`, `src/farmbench/engine/observe-alerts.ts#domainObservationAlerts` |
| Scheduler/Night caller | Day prompt leads with highest-severity alerts and nearest deadlines | `src/farmbench/providers/prompt.ts#buildDayPrompt` |
| Persisted state | Notices dedupe by id; severity survives truncation | `src/farmbench/core/ids.ts#uniqueNoticeId` |
| Observation/alert | Named deadlines pair each warning with its enabling tool | `src/farmbench/engine/observe-alerts.ts#namedDeadlines`, `src/farmbench/engine/observe-alerts.ts#noticeEnablingTool` |
| Recovery action | Tool references validate; unregistered names flag UNKNOWN_TOOL | `src/farmbench/engine/enabling-tool-integrity.ts#validateRegisteredToolReference`, `src/farmbench/engine/enabling-tool-integrity.ts#installRegisteredToolNames` |
| Buyer/disposal gate | Refusal codes stay retryable so a warned action can be retried correctly | `src/farmbench/tools/tool-codes.ts#DOMAIN_REJECTION_CODES`, `src/farmbench/tools/tool-codes.ts#canonicalToolCode` |
| Ledger/NAV settlement | No warning path mints or moves value before the enabling action settles | `src/farmbench/engine/ledger.ts#postLedgerEntry`, `src/farmbench/engine/scoring.ts#computeNav` |

Verdict: **Partially functional**

Evidence class: source-verified / MISSING — install-before-validate ordering is conventional, not enforced at the type level (see F12-01); beyond-floor truncation drops lower-severity warnings with counts only (committed-artifact, see F12-02).
