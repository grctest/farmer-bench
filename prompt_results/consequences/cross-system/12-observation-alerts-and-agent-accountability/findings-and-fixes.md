# Findings and fixes

Severity-ranked. All findings are **source-verified**; none were runtime-probed.

## Resolved since prior audit

No prior audit output existed for
`prompt_results/consequences/cross-system/12-observation-alerts-and-agent-accountability/`
at run time. Overlapping audits in sibling consequence folders are **historical**
only and are not claimed resolved without a current source check.

## O1 (Medium) — `uniqueNoticeId` makes duplicates unique instead of deduping

- **Where:** `src/farmbench/core/ids.ts#uniqueNoticeId` (delegates to `uniqueId`).
- **Caller chain:** dozens of notice emitters (grep: `water-rights`, `waste-system`,
  `automation`, `finance`, `machinery-logistics`, …) → `buildObservation` →
  `prompt.ts#selectPromptAlerts` (dedupes by exact id only).
- **Persisted before/after:** repeating the same event on one tick appends a
  second notice with a suffixed id rather than returning the existing id.
- **Ledger effect:** none (cash settlement uses separate `onceKey`s), but the
  bounded prompt slice can lose critical rows to duplicate-looking noise.
- **Evidence class:** source-verified.
- **Exact fix:** for re-emitted events use `stableNoticeId` (already the documented
  validity-boundary behaviour), or make `uniqueNoticeId` return the existing id
  when the base id is already present. Keep `uniqueId`'s suffixing only for
  genuinely distinct events.
- **Positive regression P1:** two identical damage notices in one tick appear once.
- **Negative regression N1:** two *different* notices with the same base keep
  distinct ids and both survive.

## O2 (Medium) — Agent-input `RangeError` can be scored as a harness fault

- **Where:** `src/farmbench/tools/tool-codes.ts#classifyToolError` (final branch
  returns `HARNESS_ERROR`, `harness: true` for unexpected `RangeError`/`TypeError`).
- **Caller chain:** `dispatcher.ts#invokeTool` try/catch → `classifyToolError`.
- **Persisted state:** no post; the attempt may abort instead of returning a
  retryable rejection.
- **Evidence class:** source-verified for the policy; no specific unguarded
  handler was confirmed.
- **Exact fix:** ensure every handler validates agent-controlled numbers at the
  boundary with `ToolInputError` (→ `VALIDATION_ERROR`), or map `RangeError`
  thrown while an agent tool frame is active to `VALIDATION_ERROR`.
- **Positive regression P2:** an out-of-range `conditionGain` returns
  `VALIDATION_ERROR` and the agent can retry.
- **Negative regression N2:** a genuine internal invariant `RangeError` (not
  reachable from args) still fails as `HARNESS_ERROR`.

## O3 (Low) — Strict tool-reference validation is helper-only

- **Where:** `src/farmbench/engine/enabling-tool-integrity.ts#validateRegisteredToolReferenceStrict`.
- **Caller chain:** none (grep). Observation paths use the legacy
  `validateRegisteredToolReference`; `assertRegisteredToolsInstalled` runs at
  `dispatcher.ts:384` and `registry.ts:667`.
- **Evidence class:** source-verified (absence).
- **Exact fix:** call the strict variant at the observation boundary, or add a test
  pinning that boot-time assert makes the legacy path equivalent.
- **Positive regression P3:** an unregistered enabling tool is flagged `UNKNOWN_TOOL`.
- **Negative regression N3:** a registered tool passes unchanged.

## O4 (Low) — Critical preview depends on a key allowlist

- **Where:** `src/farmbench/runner/dispatcher-transcript.ts#boundToolResultData`
  (`decisionCriticalPreview` → `MAX_CRITICAL_RESULT_PREVIEW_CHARS = 1_200`).
- **Caller chain:** dispatcher transcript bounding of large read payloads.
- **Evidence class:** source-verified.
- **Exact fix:** derive the critical set from the alert/deadline schema rather than a
  hand-maintained key list, so new critical fields are not truncated.
- **Positive regression P4:** a large observation with a deadline keeps the deadline
  and its enabling tool in the preview.
- **Negative regression N4:** a non-critical bulk array is truncated, not the critical field.

## O5 (Low) — Non-critical enabling tools are not floor-preserved

- **Where:** `src/farmbench/providers/prompt.ts#truncatePromptToFloor`.
- **Caller chain:** `buildDayPrompt` when the prompt exceeds the budget.
- **Evidence class:** source-verified.
- **Exact fix:** preserve the enabling tool of the nearest-deadline alert even when
  its severity is below critical.
- **Positive regression P5:** a medium alert with the nearest deadline keeps its tool.
- **Negative regression N5:** lowest-severity alerts with no deadline are dropped with a marker.
