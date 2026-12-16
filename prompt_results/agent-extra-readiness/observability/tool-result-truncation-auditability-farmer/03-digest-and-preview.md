# Stage 3 - Digest and preview

**Verdict:** WORKS
**Evidence:** source-verified; runtime-probed: none.

## What works

- The digest is `src/farmbench/core/canonical.ts#canonicalHash(data)` over the
  **full original** payload, not the preview (dispatcher-transcript.ts:270-275).
  Canonical hashing sorts keys by UTF-16 code units and rejects unstable values,
  so it is deterministic across machines and key orders
  (`lat.md/provenance-integrity.md#Canonical hashing`).
- Because the digest is canonical, an agent can verify it if it can obtain the
  original again (paging, `get_*` with a narrower filter, replay) and hash it
  with the same published function - the digest is recomputable in principle.
- The preview is `CRITICAL: <critical json>\n` followed by the plain serialized
  prefix bounded by `MAX_TOOL_RESULT_PREVIEW_CHARS` (2,000) minus the critical
  text length (dispatcher-transcript.ts:262-280; limits in
  `src/farmbench/runner/limits.ts`).
- `bytes` is the real serialized length and `limit` the published cap, so the
  overflow is quantified.

## What is broken or missing

- The preview is a *prefix* of `JSON.stringify(data)` with object key insertion order, which need not begin with the most decision-critical top-level keys (only the separate `critical` block does).
- The agent cannot recompute the digest from anything it has: it must re-fetch the original, and nothing tells it which narrower call would return the omitted part.
- `criticalText` is sliced as a string (stage 4), so the preview can begin with malformed JSON.

## Fix

- Order the preview by decision value (critical block, then keys in a published priority), include a `criticalDigest` for the slice, and add `nextReadHint` (a narrower tool/args) so the digest can actually be verified.
