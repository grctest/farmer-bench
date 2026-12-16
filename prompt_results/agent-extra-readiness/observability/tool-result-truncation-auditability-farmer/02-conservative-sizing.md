# Stage 2 - Conservative sizing

**Verdict:** WORKS
**Evidence:** source-verified; runtime-probed: none.

## What works

`src/farmbench/runner/dispatcher-transcript.ts#estimateJsonBytes`
(dispatcher-transcript.ts:117-159) deliberately over-counts, so an under-cap estimate guarantees an under-cap payload:

- strings count their JSON-encoded byte length (including quotes);
- numbers count 24 bytes (far more than any serialized number);
- booleans 5, null 4, undefined/function/symbol 4 (they are omitted or become null);
- objects add a brace pair and one comma per extra entry, plus each key's encoded length + 1;
- arrays add a bracket pair and one comma per extra element.

It is iterative (explicit stack, no recursion), tracks seen objects with a
`WeakSet`, returns `limit + 1` for cycles or BigInt (exactly the cases where
`JSON.stringify` would fail), and short-circuits once `bytes > limit`.

`boundToolResultData` then re-checks the real serialized size before truncating
(dispatcher-transcript.ts:247-261): an over-estimate alone never causes
truncation. So the only truncations are for genuinely oversized payloads.

## What is broken or missing

- The estimate is not exposed in the envelope, so the conservative margin is invisible.
- `seen` is a global set, not a path set: a DAG that shares one object twice is treated as a cycle (`limit+1`) and then really serialized - correct, just over-conservative.

## Fix

- Publish `estimatedBytes` beside `bytes` for auditability; optionally track ancestors instead of all seen objects to distinguish DAG sharing from cycles.
