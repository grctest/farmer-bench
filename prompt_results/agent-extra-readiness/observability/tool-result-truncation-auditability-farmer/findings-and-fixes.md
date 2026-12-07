# Findings and fixes - tool-result-truncation-auditability farmer

Ranked Critical / High / Medium / Low. Evidence class in brackets.

## F-13-01 - Unserializable oversized result has no digest, preview or critical slice

- **Severity**: Medium
- **Evidence class**: source-verified
- **File/symbol**: `src/farmbench/runner/dispatcher-transcript.ts#boundToolResultData` (`:256-266`)
- **Why**: When `JSON.stringify(data)` throws (cycles; BigInt is already bailed earlier), the function returns `{truncated, bytes, limit, reason}` only. The agent learns the read was bounded but gets no digest to audit, no preview, and no critical alerts/deadlines. A loss that cannot be inspected is exactly what the lens forbids.
- **Fix**: Before bailing, run `decisionCriticalPreview(data)` and compute the digest with a cycle-tolerant canonicalizer (or `canonicalHash` on a sanitized copy), and return `{truncated, bytes, limit, digest, critical, reason}`. If no digest can be computed, set an explicit `digestUnavailable: true`.
- **Regression scenario**:
  - Positive: a cyclic payload still yields a `critical` summary (when it has alerts) and a digest or `digestUnavailable: true`.
  - Negative: a serializable oversized payload is unchanged.

## F-13-02 - Critical extraction covers only alerts/deadlines/cashFlow/herdCare

- **Severity**: Medium
- **Evidence class**: source-verified
- **File/symbol**: `src/farmbench/runner/dispatcher-transcript.ts#decisionCriticalPreview` (`:192-249`)
- **Why**: The preview preserves only those four shapes. For a bounded `get_observation`, `notices` (which name enabling tools), `workOrders` (paused/blocked recovery), `fields` and the `finance` detail are dropped without any critical summary or dropped-count evidence. An agent can lose the enabling tool it needs to recover while the truncation marker looks complete.
- **Fix**: Extend the extractor to preserve (with caps and dropped-id disclosure) notices with enabling tools, non-terminal/paused work orders, and the finance block; or emit a `criticalOmitted: ['notices','workOrders',...]` list so the loss is explicit.
- **Regression scenario**:
  - Positive: a bounded observation with a notice carrying `enablingTool` shows that notice in `critical.notices`.
  - Negative: an observation with no alerts/deadlines still reports no `critical` key.

## F-13-03 - Critical block can be sliced mid-JSON

- **Severity**: Low
- **Evidence class**: source-verified
- **File/symbol**: `src/farmbench/runner/dispatcher-transcript.ts#boundToolResultData` (`:270-276`)
- **Why**: `criticalText = (\`CRITICAL: ${JSON.stringify(critical)}\n\`).slice(0, MAX_CRITICAL_RESULT_PREVIEW_CHARS)`. A 1,200-char cut can land inside a string or object, so the block is not machine-parseable even though it looks structured.
- **Fix**: Shrink the critical object until its serialized form fits (drop the least severe entries first), or wrap it as a JSON field rather than string-slicing.
- **Regression scenario**:
  - Positive: a large critical set is reduced to a valid JSON object under the cap.
  - Negative: a small critical set is emitted byte-identically.

## F-13-04 - Preview and digest use different orderings, so the agent cannot self-verify

- **Severity**: Low
- **Evidence class**: source-verified
- **File/symbol**: `dispatcher-transcript.ts` (`:267-287`); `src/farmbench/core/canonical.ts#canonicalHash` (`:56-64`)
- **Why**: The digest is `canonicalHash(data)` (sorted keys), the preview is a prefix of `JSON.stringify(data)` (insertion order). Even with a complete preview the agent could not reproduce the digest, so auditability depends on a trusted party holding the original.
- **Fix**: Publish the canonical serialized form (or a canonical prefix) as the preview, plus the encoding version, so the digest is checkable from the payload alone.
- **Regression scenario**:
  - Positive: hashing the published canonical preview prefix reproduces the published digest for a full-length preview.
  - Negative: the digest of the original object is unchanged.

## F-13-05 - Array-rooted oversized payload gets no critical extraction

- **Severity**: Low
- **Evidence class**: source-verified
- **File/symbol**: `decisionCriticalPreview` (`dispatcher-transcript.ts:194-197`)
- **Why**: It returns `undefined` for arrays, so any tool that returns a top-level array of records (each possibly carrying alerts or deadlines) loses all critical preservation on truncation.
- **Fix**: Walk array elements and aggregate their alerts/deadlines into the critical object, applying the same caps.
- **Regression scenario**:
  - Positive: an array of field records with one high alert preserves that alert.
  - Negative: an array with no alerts yields no critical block.

## F-13-06 - Prompt body cache keys on transcript length, not content

- **Severity**: Low
- **Evidence class**: source-verified
- **File/symbol**: `src/farmbench/providers/prompt.ts#buildDayPrompt` (`:587-603`)
- **Why**: `observationCacheKey` includes `options.transcript?.length` and `session.transcript.length`; `promptContentHash` (which would hash content) is only added when the caller opts in, which `buildDayPrompt` callers do not. Two different transcripts of equal length for the same state can therefore reuse the wrong serialized body from `OBSERVATION_BODY_CACHE`.
- **Fix**: Include `canonicalHash(todayTranscript())` in the body-cache key unconditionally.
- **Regression scenario**:
  - Positive: two same-length, different-content transcripts produce two cache entries and correct bodies.
  - Negative: an unchanged transcript reuses one entry.

## Verified - not a defect

- The estimator is conservative for every JSON value class (`dispatcher-transcript.ts:125-166`), and the actual byte length is re-checked before returning (`:267-268`).
- The primary observation cache is identity-keyed and evicts FIFO (`observe.ts:698-757`).
- Bounding is applied after projection and the bounded envelope is what idempotency stores (`dispatcher.ts:962-983`).
