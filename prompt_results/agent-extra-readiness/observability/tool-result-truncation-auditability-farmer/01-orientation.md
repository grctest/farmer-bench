# Stage 1 - Orientation

**Verdict:** WORKS
**Evidence:** source-verified; runtime-probed: none.

## What works

When a read is oversized, `src/farmbench/runner/dispatcher-transcript.ts#boundToolResultData`
(dispatcher-transcript.ts:246-281) replaces the payload with:

- `truncated: true`;
- `bytes` (actual UTF-8 length of the serialized original);
- `limit` (`src/farmbench/runner/limits.ts#MAX_TOOL_RESULT_BYTES`, 512 KiB);
- `digest` (`canonicalHash(data)`);
- optional `critical` (decision-critical slice);
- `preview` (`CRITICAL: <json>\n` prefix plus a prefix of the serialized original).

`lat.md/runner-internals.md#Turn transcripts` documents the same contract
(`{truncated, bytes, limit, digest, critical, preview}` under the 512 KiB cap).

Under the cap, the original object is returned unchanged, so the shape only
appears when it is needed.

## What is broken or missing

- There is no `omittedBytes`/`fields` manifest: the agent knows the total size and the digest but not which top-level keys were cut (the preview is a raw prefix).
- `reason: 'unserializable tool result'` is returned for cycles/BigInt without a digest or preview (dispatcher-transcript.ts:249-259), so an unserializable result is bounded but not auditable.

## Fix

- Include `topLevelKeys` and `omittedKeys` (computed from the original object) in the truncated envelope, and attach the estimator's value as `estimatedBytes` when serialization fails.
