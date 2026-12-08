# Findings and fixes - tool-result-truncation-auditability farmer

Ranked Critical / High / Medium / Low. Evidence class in brackets.

## F-13-01 - Unserializable oversized result has no digest, preview or critical slice

- **Severity**: Medium
- **Evidence class**: source-verified
- **File/symbol**: `src/farmbench/runner/dispatcher-transcript.ts#boundToolResultData` (`:256-266`)
- **Re-verified**: `src/farmbench/runner/dispatcher-transcript.ts:257-266` - the `catch` returns `{truncated, bytes, limit, reason}` only, and `bytes` there is `estimateJsonBytes(data)` which is `limit + 1` for a cycle/BigInt bail (`:142-145`), not the real size (source-verified).
- **Why**: When `JSON.stringify(data)` throws (cycles; BigInt is already bailed earlier), the function returns `{truncated, bytes, limit, reason}` only. The agent learns the read was bounded but gets no digest to audit, no preview, and no critical alerts/deadlines. A loss that cannot be inspected is exactly what the lens forbids.
- **Fix**: Before bailing, run `decisionCriticalPreview(data)` and compute the digest with a cycle-tolerant canonicalizer (or `canonicalHash` on a sanitized copy), and return `{truncated, bytes, limit, digest, critical, reason}`. If no digest can be computed, set an explicit `digestUnavailable: true`.
- **Improved fix:** `canonicalHash` cannot be used as-is here: `canonicalStringify` throws on cycles (`canonical.ts:116-118`), and it also throws on BigInt/undefined/non-plain objects (`:98-118,162-166`). The sanitized copy must be built first (replace cycle back-references with a marker, coerce unsupported leaves), and `decisionCriticalPreview(data)` must be sanitized too before `JSON.stringify(critical)` at `:273`, because an alert record can itself be cyclic. Also stop reporting the estimator's `limit + 1` as `bytes`; report a lower bound such as `bytesAtLeast: limit + 1` or the sanitized serialized size.
- **Regression scenario**:
  - Positive: a cyclic payload still yields a `critical` summary (when it has alerts) and a digest or `digestUnavailable: true`.
  - Negative: a serializable oversized payload is unchanged.
  - Added: a cyclic payload whose `alerts[0]` has a back-reference still returns an envelope (no throw from `JSON.stringify(critical)`).

## F-13-02 - Critical extraction covers only alerts/deadlines/cashFlow/herdCare

- **Severity**: Medium
- **Evidence class**: source-verified
- **File/symbol**: `src/farmbench/runner/dispatcher-transcript.ts#decisionCriticalPreview` (`:192-249`)
- **Re-verified**: `src/farmbench/runner/dispatcher-transcript.ts:192-249`; `NoticeObservation.enablingTool` exists (`engine/observe.ts:1448-1460`) and `Observation.notices`/`workOrderIds`/`fields`/`finance` are part of the same payload (`observe.ts:2013,2038,2065,2054`), none of them extracted (source-verified).
- **Why**: The preview preserves only those four shapes. For a bounded `get_observation`, `notices` (which name enabling tools), `workOrders` (paused/blocked recovery), `fields` and the `finance` detail are dropped without any critical summary or dropped-count evidence. An agent can lose the enabling tool it needs to recover while the truncation marker looks complete.
- **Fix**: Extend the extractor to preserve (with caps and dropped-id disclosure) notices with enabling tools, non-terminal/paused work orders, and the finance block; or emit a `criticalOmitted: ['notices','workOrders',...]` list so the loss is explicit.
- **Regression scenario**:
  - Positive: a bounded observation with a notice carrying `enablingTool` shows that notice in `critical.notices`.
  - Negative: an observation with no alerts/deadlines still reports no `critical` key.

## F-13-03 - Critical block can be sliced mid-JSON

- **Severity**: Low
- **Evidence class**: source-verified
- **File/symbol**: `src/farmbench/runner/dispatcher-transcript.ts#boundToolResultData` (`:270-276`)
- **Re-verified**: `src/farmbench/runner/dispatcher-transcript.ts:269-276` (slice to `MAX_CRITICAL_RESULT_PREVIEW_CHARS` = 1,200, `runner/limits.ts:28`) (source-verified).
- **Why**: `criticalText = (\`CRITICAL: ${JSON.stringify(critical)}\n\`).slice(0, MAX_CRITICAL_RESULT_PREVIEW_CHARS)`. A 1,200-char cut can land inside a string or object, so the block is not machine-parseable even though it looks structured.
- **Fix**: Shrink the critical object until its serialized form fits (drop the least severe entries first), or wrap it as a JSON field rather than string-slicing.
- **Regression scenario**:
  - Positive: a large critical set is reduced to a valid JSON object under the cap.
  - Negative: a small critical set is emitted byte-identically.

## F-13-04 - Preview and digest use different orderings, so the agent cannot self-verify

- **Severity**: Low
- **Evidence class**: source-verified
- **File/symbol**: `dispatcher-transcript.ts` (`:267-287`); `src/farmbench/core/canonical.ts#canonicalHash` (`:56-64`)
- **Re-verified**: `dispatcher-transcript.ts:281,283-286` hashes canonical order and previews `JSON.stringify` order; `canonical.ts:56-64,180-190` sorts keys (source-verified).
- **Why**: The digest is `canonicalHash(data)` (sorted keys), the preview is a prefix of `JSON.stringify(data)` (insertion order). Even with a complete preview the agent could not reproduce the digest, so auditability depends on a trusted party holding the original.
- **Fix**: Publish the canonical serialized form (or a canonical prefix) as the preview, plus the encoding version, so the digest is checkable from the payload alone.
- **Fix assessment: Needs improvement.** A prefix of a canonical serialization still cannot reproduce a hash of the whole document, so "checkable from the payload alone" only holds when the preview is complete. A verifiable design needs either chunk digests (e.g. a hash per preview chunk plus the chunk count, so the agent can verify each retained chunk) or two digests: `digest` of the full original and `previewDigest` of exactly the bytes published. Keep the encoding version either way.
- **Regression scenario**:
  - Positive: hashing the published canonical preview prefix reproduces the published digest for a full-length preview.
  - Negative: the digest of the original object is unchanged.

## F-13-05 - Array-rooted oversized payload gets no critical extraction

- **Severity**: Low
- **Evidence class**: source-verified
- **File/symbol**: `decisionCriticalPreview` (`dispatcher-transcript.ts:194-197`)
- **Re-verified**: `src/farmbench/runner/dispatcher-transcript.ts:195-197` returns `undefined` for arrays (source-verified).
- **Why**: It returns `undefined` for arrays, so any tool that returns a top-level array of records (each possibly carrying alerts or deadlines) loses all critical preservation on truncation.
- **Fix**: Walk array elements and aggregate their alerts/deadlines into the critical object, applying the same caps.
- **Regression scenario**:
  - Positive: an array of field records with one high alert preserves that alert.
  - Negative: an array with no alerts yields no critical block.

## F-13-06 - Prompt body cache keys on transcript length, not content

- **Severity**: Low
- **Evidence class**: source-verified
- **File/symbol**: `src/farmbench/providers/prompt.ts#buildDayPrompt` (`:587-603`)
- **Re-verified**: `providers/prompt.ts:587-603` uses `options.transcript?.length ?? -1` and `session.transcript.length` unless `promptContentHash` is requested; `:609-618` caches only `JSON.stringify(displayAreaFields(view, perturbation))`; the cached `body` includes `activity.transcript` (`engine/observe-views.ts:3581-3591,4111`), which depends on transcript content (source-verified).
- **Why**: `observationCacheKey` includes `options.transcript?.length` and `session.transcript.length`; `promptContentHash` (which would hash content) is only added when the caller opts in, which `buildDayPrompt` callers do not. Two different transcripts of equal length for the same state can therefore reuse the wrong serialized body from `OBSERVATION_BODY_CACHE`.
- **Fix**: Include `canonicalHash(todayTranscript())` in the body-cache key unconditionally.
- **Fix assessment: Needs improvement.** `todayTranscript()` is capped at the last 5 entries and mapped to `{phase, round, toolCalls, errorCode}` (`prompt.ts:573-586`), while the cached `body` carries the full current-day `activity.transcript` (trimmed to 5 only on a non-cached re-render, `prompt.ts:735-751,867`). Two transcripts that agree in their last 5 summaries but differ earlier would still collide. Hash the actual body inputs instead: `canonicalHash({ view: observationForPrompt, perturbation })`, or simply pass `promptContentHash: true` for every `buildDayPrompt` call.
- **Regression scenario**:
  - Positive: two same-length, different-content transcripts produce two cache entries and correct bodies.
  - Negative: an unchanged transcript reuses one entry.

## Verified - not a defect

- The estimator is conservative for every JSON value class (`dispatcher-transcript.ts:125-166`), and the actual byte length is re-checked before returning (`:267-268`).
- The primary observation cache is identity-keyed and evicts FIFO (`observe.ts:698-757`).
- Bounding is applied after projection and the bounded envelope is what idempotency stores (`dispatcher.ts:962-983`).

## New findings (enhancement pass)

### NEW-01 - The digest line can throw for JSON-serializable payloads that canonical JSON rejects

- **Severity**: Low (Medium if a real oversized payload carries `undefined`/non-finite values - the throw aborts the dispatch instead of returning a bounded envelope)
- **Evidence class**: source-verified code path; reachability needs runtime
- **File/symbol**: `src/farmbench/runner/dispatcher-transcript.ts#boundToolResultData` (`:281`), `src/farmbench/core/canonical.ts#canonicalStringify` (`:98-118`, `:162-166`, `:181-187`), dispatch call site `src/farmbench/runner/dispatcher.ts` (`:968`)
- **Why**: `boundToolResultData` guards `JSON.stringify` with try/catch (`:257-266`) but calls `canonicalHash(data)` unguarded (`:281`). Canonical JSON is stricter than JSON: it throws for `undefined`, non-finite numbers, non-plain objects and accessor properties. A payload that serializes fine (undefined object fields are omitted, `NaN` becomes `null`) but is oversized therefore throws a `TypeError` out of the bounding step. That call is outside the handler try/catch (`dispatcher.ts:1455-1474` wraps only `tool.invoke`; bounding runs at `:968`), so it escapes as a rejected dispatch instead of a tool envelope - the provider loop converts it to a `harness_error` (`providers/session.ts:984-1004`), but `invokeTool`/`invokeBatch` callers such as `play.ts` and `human-baseline.ts` get a rejection. The same applies to the `critical` slice if a nested record is non-canonical.
- **Fix**: Make the digest path total: sanitize the payload once (strip/replace `undefined`, non-finite numbers, unsupported objects; break cycles) and use the sanitized value for both `decisionCriticalPreview` and `canonicalHash`, wrapped in try/catch that falls back to `digestUnavailable: true`. Add a unit test that an oversized payload containing an `undefined` field returns a bounded envelope instead of throwing.
- **Regression scenario**:
  - Positive: an oversized payload with `{ note: undefined, big: <many records> }` returns `{truncated: true, digest | digestUnavailable, preview}` and the run continues.
  - Negative: a normal oversized payload keeps its current digest (the sanitizer is a no-op on canonical-safe data).

## Enhancement pass summary

| Finding | Original | Disposition |
| --- | --- | --- |
| F-13-01 | Medium | Confirmed; fix improved (canonicalHash is not cycle-tolerant; `bytes` is a lower bound) |
| F-13-02 | Medium | Confirmed |
| F-13-03 | Low | Confirmed |
| F-13-04 | Low | Confirmed; fix needs improvement (prefix cannot verify a whole-document digest) |
| F-13-05 | Low | Confirmed |
| F-13-06 | Low | Confirmed; fix needs improvement (todayTranscript is capped/summarized) |
| NEW-01 | - | New, Low (digest path can throw) |

Counts: 6 confirmed / 0 corrected / 0 invalidated / 1 new. Runtime not re-probed (source audit only; no dispatcher probe authorized).
