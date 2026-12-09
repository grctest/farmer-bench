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
- Re-verified: `ids.ts:192-203` still delegates to `uniqueId` (`:134-143`,
  suffixes on collision). The only "validity boundary" is
  `assertNoticeStableIdReemission` (`invariants-notice-dedup.ts:63-86`), called
  from `tick.ts:109-115` only when `FARMBENCH_VALIDATE_SUMMARY === '1'` and with a
  synthetic `SUMMARY-<y>-<d>-<phase>` key, so it cannot catch a real emitter's
  duplicate (source-verified).

## O2 (Medium, corrected) — Agent-input `RangeError` can be scored as a harness fault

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
- **Correction (enhancement pass):** a concrete unguarded handler is now
  confirmed. `field-work.ts:136-168` (`soilTestConditionsArg`) throws raw
  `TypeError` for agent-controlled `samplingConditions` (not an object at
  `:141`, unknown key at `:156`, non-number at `:162`), and
  `classifyToolError` (`tool-codes.ts:942-955`) maps an unexpected
  `TypeError`/`RangeError` to `HARNESS_ERROR`, `harness: true`. Improved fix:
  throw `ToolInputError` at that boundary (and audit the other
  `tools/registry` throw sites) before changing the global classification
  (source-verified).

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
- Re-verified: grep over `src/farmbench` finds `validateRegisteredToolReferenceStrict`
  only at its definition (`enabling-tool-integrity.ts:139`) and a comment
  (`:154`); no caller (source-verified).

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
- Re-verified: `dispatcher-transcript.ts:192-250` still builds the critical slice
  from hand-named keys (`alerts`/`deadlines`/`cashFlow`/`herdCare`) and
  `limits.ts:28` still caps the preview at 1_200 chars (source-verified).

## O5 (Low, corrected) — Non-critical enabling tools are not floor-preserved

- **Where:** `src/farmbench/providers/prompt.ts#truncatePromptToFloor`.
- **Caller chain:** `buildDayPrompt` when the prompt exceeds the budget.
- **Evidence class:** source-verified.
- **Exact fix:** preserve the enabling tool of the nearest-deadline alert even when
  its severity is below critical.
- **Positive regression P5:** a medium alert with the nearest deadline keeps its tool.
- **Negative regression N5:** lowest-severity alerts with no deadline are dropped with a marker.
- **Correction (enhancement pass):** the claim is too broad.
  `truncatePromptToFloor` already preserves `enablingTool` for dropped
  deadline-bearing alerts in `nearestDeadlines` (`prompt.ts:424-435,468`) and for
  the first 8 dropped warnings regardless of severity (`:399-413,467`). The
  residual gap is narrower: `nearestDeadlines` reads only `dropped`, and the
  head is cut with `prompt.slice(0, budget - needed)` (`:477`), so a
  non-critical alert that is retained in `alerts` but falls past the cut, or a
  dropped alert beyond the 8-item slices, can lose its enabling tool.
  Improved fix: build the nearest-deadline floor from all alerts (retained and
  dropped), not only `dropped` (source-verified).

## New findings (enhancement pass)

None. The re-read of the ids, tool-code, prompt and transcript surfaces found
no additional defect beyond O1-O5 with the required evidence standard.

## Enhancement pass summary

| ID | Original severity | Disposition | Current evidence |
|---|---|---|---|
| O1 | Medium | Confirmed | `ids.ts:134-143,192-203`; `tick.ts:109-115` (env-gated synthetic check) |
| O2 | Medium | Corrected | `field-work.ts:136-168`; `tool-codes.ts:942-955` |
| O3 | Low | Confirmed | `enabling-tool-integrity.ts:139` (no caller) |
| O4 | Low | Confirmed | `dispatcher-transcript.ts:192-250`; `limits.ts:28` |
| O5 | Low | Corrected | `prompt.ts:399-435,467-468,477` |

Counts: 3 confirmed / 2 corrected / 0 invalidated / 0 new. Nothing needed
runtime: no dispatcher probe was authorized and runtime was not re-probed.

<!-- implementation-progress:start -->
## Implementation progress (updated)

Related fixes have been implemented in source since this report was written:

- `FIX-SOILTEST-ENVELOPE` - Malformed soil-test conditions and missing seed return envelopes, not throws. Source: `tools/registry/field-work.ts`. Test: `tests/unit/tools/enh-handler-envelopes.test.ts`.

Re-verify scope before re-reporting. If the specific finding is closed, mark it closed;
if a residual gap remains, narrow the finding to that gap. Full register:
`prompt_results/_synthesis/06-implementation-register.md`.
<!-- implementation-progress:end -->
