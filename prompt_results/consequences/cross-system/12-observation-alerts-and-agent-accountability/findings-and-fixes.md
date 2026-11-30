# Findings and fixes

Fresh source-only analysis of observation and accountability. Prior reports treated as historical leads.

## 12-F1 — Beyond-floor truncation drops warnings with counts only

Severity: Medium

Exact file/symbol: `src/farmbench/providers/prompt.ts#truncatePromptToFloor`

Caller chain and gap: selectPromptAlerts ranks critical alerts and nearest deadlines first and truncatePromptToFloor guarantees a deadline floor, but content beyond the floor is summarized by counts. An enabling tool attached to a dropped non-floor alert may therefore be invisible in the slice even though the alert text was generated. The floor protects deadlines, not every enabling tool.

Ledger/NAV effect: No mis-settlement; risk is a correct agent lacking the advertised remedy for a real but sub-floor warning.

Fix: Retain enabling-tool references for dropped critical-or-higher alerts alongside the counts, or expose a spillover pointer the agent can page with a read tool.

Positive regression: Build a busy day at full observability; every critical alert keeps cause, ids, deadline, and resolving tool in the slice.

Negative regression: Build a busy day at reduced observability; dropped alerts leave counts, and the missing enabling tools are recorded as an accountability gap, not claimed present.

## 12-F2 — Duplicate-notice safety rests on caller id discipline, not a central registry

Severity: Low

Exact file/symbol: `src/farmbench/core/ids.ts#uniqueNoticeId`

Caller chain and gap: uniqueNoticeId dedupes against the existing notice list and is used consistently across engines, but two different id strings for the same underlying event would still double-post. No central event-to-notice registry was verified; correctness depends on every caller choosing stable ids.

Ledger/NAV effect: No double-posting verified in traced paths; risk is a future caller minting a fresh id per tick.

Fix: Document the stable-id convention beside uniqueNoticeId and add a regression that re-emits the same event twice expecting a single notice.

Positive regression: Re-emit the same settlement event twice; one notice exists with one id.

Negative regression: Emit with a fresh id per tick; the resulting duplicate is flagged as a caller bug by the convention test.

## Resolved since prior audit

### F12-01 (prior) Enabling-tool validation depends on install ordering — resolved

Resolved. src/farmbench/engine/enabling-tool-integrity.ts#assertRegisteredToolsInstalled fails closed when the registry is not installed, installRegisteredToolNames is called at tool registry construction and session boot, and session plus observation paths can use validateRegisteredToolReferenceStrict which flags UNKNOWN_TOOL and EMPTY_REFERENCE. The legacy pass-through validateRegisteredToolReference remains only for bare fixtures.

### Domain refusal handling — resolved

Resolved. src/farmbench/tools/tool-codes.ts#DOMAIN_REJECTION_CODES with isDomainRejectionCode, canonicalToolCode, and requireToolResultCode keeps registered domain refusals retryable (rejected, not harness-aborted) through dispatcher handling.

### Result bounding and prompt parity — resolved

Resolved. boundToolResultData with estimateJsonBytes fronts critical previews under MAX_CRITICAL_RESULT_PREVIEW_CHARS, and src/farmbench/validity/disclosure.ts#promptParityGate measures prompt-versus-engine disclosure instead of self-attesting it.

## Verified as current (not findings)

- Observation core with delta — `src/farmbench/engine/observe.ts#buildObservation`

- Enabling-tool fail-closed install — `src/farmbench/engine/enabling-tool-integrity.ts#assertRegisteredToolsInstalled`

- Strict tool-reference validation — `src/farmbench/engine/enabling-tool-integrity.ts#validateRegisteredToolReferenceStrict`

- Alert ranking plus deadline floor — `src/farmbench/providers/prompt.ts#selectPromptAlerts`

- Truncation floor — `src/farmbench/providers/prompt.ts#truncatePromptToFloor`

- Critical preview bounding — `src/farmbench/runner/dispatcher-transcript.ts#boundToolResultData`

- Unique notice ids — `src/farmbench/core/ids.ts#uniqueNoticeId`

- Prompt parity measurement — `src/farmbench/validity/disclosure.ts#promptParityGate`

- Frost gate round-trip parity — `src/farmbench/engine/weather.ts#assertFrostHarvestGateParity`

- Retryable domain refusals — `src/farmbench/tools/tool-codes.ts#isDomainRejectionCode`
