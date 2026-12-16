# Findings and fixes - tool-result truncation auditability

**Verdict: READY.** Binding is conservative and re-checked against real bytes,
the digest covers the full original, and decision-critical rows survive with
dropped-id counts. Remaining items are cosmetic/coverage.
Evidence: source-verified; runtime-probed: none.

## Medium

### F1 - Preview can be malformed JSON when the critical block is sliced

- Evidence: `src/farmbench/runner/dispatcher-transcript.ts#boundToolResultData`
  builds `criticalText` as `JSON.stringify(critical).slice(0, MAX_CRITICAL_RESULT_PREVIEW_CHARS)`
  (dispatcher-transcript.ts:262-269).
- Impact: the human-readable preview can lose the closing brace and last records; the structured `critical` envelope field stays valid.
- Fix: cap each list (`alerts`, `deadlines`, `herdCare`) before serializing, or re-serialize a bounded object rather than slicing the string.

### F2 - Critical extraction covers only four families

- Evidence: `decisionCriticalPreview` reads alerts/deadlines/cashFlow/herdCare
  (dispatcher-transcript.ts:185-243).
- Impact: an oversized read whose only critical content is a notice with an enabling tool or a paused work-order deadline loses it from the preview.
- Fix: extend the extractor to notices (with `enablingTool`), work orders with
  `dueDay`/`pausedReason`, and finance/NAV fields; keep the per-list cap.

### F3 - Digest is not independently verifiable from what the agent holds

- Evidence: `digest: canonicalHash(data)` over the full original
  (dispatcher-transcript.ts:246-281) with no narrower-read hint.
- Impact: the agent can see that a digest exists but cannot recompute it without re-fetching the original, and it is told nothing about how.
- Fix: add `nextReadHint` (tool + narrowed args) and, where cheap, a per-section digest.

## Low

### F4 - Unserializable results have no digest or preview

- Evidence: catch branch returns `{truncated, bytes: estimate, limit, reason}`
  (dispatcher-transcript.ts:249-259).
- Fix: add `estimatedBytes` and a best-effort top-level key list.

### F5 - Estimator margin is not published

- Evidence: `estimateJsonBytes` is conservative (dispatcher-transcript.ts:117-159) but the estimate is not in the envelope.
- Fix: include `estimatedBytes`.

### F6: `changedRecords` ignores `removedIds`-only changes

- Evidence: it reads arrays or `{added, changed}` (dispatcher-transcript.ts:161-168).
- Fix: include `removedIds` in the critical slice.

## Verified working (not findings)

- Conservative estimator with cycle/BigInt fail-closed
  (dispatcher-transcript.ts:117-159) and a real-bytes re-check before truncation
  (247-261).
- `MAX_TOOL_RESULT_BYTES` is the published 512 KiB cap
  (`src/farmbench/runner/limits.ts`).
- Digest is canonical over the full original
  (`src/farmbench/core/canonical.ts#canonicalHash`).
- Critical alerts keep dropped-id counts (dispatcher-transcript.ts:208-228).
- Observability projection is applied before bounding, and caches hold engine
  views, not truncated payloads (dispatcher-transcript.ts:63-98;
  `src/farmbench/engine/observe.ts#cachedObservation`).
