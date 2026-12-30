# Stage 2 — Conservative sizing

## Scope

Does the estimator over-count before serialization so an under-cap estimate guarantees an under-cap payload?

## Contract

`lat.md/runner-internals.md#Observation and result caching`: "`estimateJsonBytes` over-counts keys, quotes and structural punctuation and returns `limit + 1` for cycles or BigInt, so an estimate under the cap guarantees the serialized form is also under it — this avoids serializing every read just to size it." `src/farmbench/runner/dispatcher-transcript.ts#estimateJsonBytes` (lines 391-441).

## What works

- The estimator is conservative for every serializable value shape probed (`probe-02`): empty object/array (2/2), nested (78/31), multi-byte UTF-8 (55/55), JSON escapes (50/50), non-finite numbers (59/19), `undefined` values (48/10), shared refs and cycles (limit+1).
- Cycles and BigInt return `limit + 1`; unserializable payloads are caught in `boundToolResultData` (JSON.stringify try/catch, lines 551-561) and returned as `{truncated, bytes, limit, reason}`.
- A false positive estimate does not truncate: when `estimate > limit` but `bytes <= limit`, `boundToolResultData` returns the original data (day-1 observation 100,625 B confirmed, `probe-01`).
- The fast path is bypassed safely and the actual UTF-8 size is measured before deciding to truncate.

## What is broken or missing for an AI agent

- **Shared references are reported as cycles, defeating the estimator on every real observation.** `estimateJsonBytes` adds every visited object to a single `WeakSet` and returns `limit + 1` on the second encounter (lines 401-404), even when the reference is a DAG, not a cycle. The seed-1 observation reuses objects by identity in 86 places (e.g. `herds[0].welfare` === `herds[0].detail.welfare`; `probe-02`). Result: a 100,625-byte day-1 observation estimates as `524,289` (`limit + 1`) and a 68-byte payload with two references to one object also estimates as `524,289`. This makes the documented optimization ("avoids serializing every read just to size it") false for real observations — `boundToolResultData` falls back to `JSON.stringify` on every call.
- **`toJSON` values can under-count.** The estimator walks own enumerable entries (`Object.entries`, line 409), not the serialized form. A `Date` or custom `toJSON` object with no enumerable keys estimates as `{}` (2 bytes) while `JSON.stringify` emits a 24+ byte string. Nothing in today's observation uses `toJSON`, but the guarantee "estimate under cap ⇒ serialized under cap" is not structural. This is a latent correctness gap (F8).
- **The estimator's `limit + 1` path is the only way a >cap read is detected; and detection then hits the digest bug.** Because every real observation trips `limit + 1`, the bound path runs, and `canonicalHash(data)` throws on the `undefined` optional fields (Stage 3, F1). So the estimator's over-count is not just a missed optimization: it routes every read into the failing code path.

## How to fix

- In `estimateJsonBytes`, track the active recursion path (`Set<object>`) and pop after visiting, instead of a permanent `WeakSet`: return `limit + 1` only for a true cycle, and let shared references be counted (they serialize twice, so they must be).
- For the `toJSON` guarantee, either reject/serialize values with `toJSON` through `JSON.stringify` on that subtree, or state the guarantee only for plain JSON data and check `typeof (value as {toJSON?: unknown}).toJSON === 'function'` to fall back to `JSON.stringify(value)` for sizing.
- Once the DAG false positive is fixed, the genuine day-1 observation (~100 KB) stays on the fast path and only true over-cap reads pay for `JSON.stringify`.

## Evidence

- `probe-02-conservative-sizing.seed1.ts` / `.out` — estimate vs actual for 10 shapes, natural observation DAG, forced over-cap.
- `src/farmbench/runner/dispatcher-transcript.ts:391-441` (`estimateJsonBytes`), `548-577` (`boundToolResultData`).

