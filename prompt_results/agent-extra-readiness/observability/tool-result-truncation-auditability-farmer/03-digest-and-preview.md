# 3. Digest and preview — auditable bounded result

**Verdict: PASS (source-verified).**

## Contract / docs

`lat.md/runner-internals.md#Observation and result caching` — a truncated preview carries a `canonicalHash` digest so it stays auditable against the original payload.

## Evidence

- **source-verified** — `src/farmbench/runner/dispatcher-transcript.ts:228` sets `digest: canonicalHash(data)` over the full original object; `src/farmbench/core/canonical.ts#canonicalHash` prefixes `farmbench-canonical-json-v1` and sorts keys by UTF-16 code units, so the digest is recomputable from the original value.
- **source-verified** — lines 230-233 build `preview` from the critical slice plus the leading serialized text, bounded by `MAX_TOOL_RESULT_PREVIEW_CHARS`.

## What works

For any payload that actually enters the bounding branch, the digest is a deterministic function of the original data and the preview is bounded.

## What is broken / missing

The digest is recomputable only by an operator who still holds the original value (TR-02, Medium): the agent sees `digest` but not the input, so it cannot verify the truncation itself. This is an auditability limitation, not a correctness defect.

## Fix

Also emit a digest of the retained `preview` and the byte count, and store the original digest in the transcript for operator verification.
