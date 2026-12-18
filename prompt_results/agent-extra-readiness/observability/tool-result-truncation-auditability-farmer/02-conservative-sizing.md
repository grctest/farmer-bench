# Stage 2 - Conservative sizing

## Contract

The estimator must over-count before serialization, so that an estimate under
the cap guarantees the serialized payload is under the cap.

Docs:
- `lat.md/runner-internals.md#Observation and result caching` -
  "`estimateJsonBytes` over-counts keys, quotes and structural punctuation and
  returns `limit + 1` for cycles or BigInt, so an estimate under the cap
  guarantees the serialized form is also under it - this avoids serializing
  every read just to size it."
- `lat.md/providers.md#Agent observability` - "Bounded results first use
  `estimateJsonBytes` (conservative over-count; `limit + 1` for cycles or
  BigInt) ... under a 512 KiB cap."

## What works

`src/farmbench/runner/dispatcher-transcript.ts#estimateJsonBytes`
(`dispatcher-transcript.ts:118-159`) walks the value iteratively and counts:

- strings: `Buffer.byteLength(JSON.stringify(s), 'utf8')` - exact JSON length,
  including escapes (line 130);
- keys: the same exact measure plus one for the colon (line 148);
- numbers: a flat 24 bytes (line 132). A finite IEEE-754 double never serializes
  to more than 24 JSON characters, so this is a strict over-count;
- booleans: 5 (line 133) against at most 5 (`false`), null: 4 (line 127) exact;
- arrays/objects: 2 for the delimiters plus one comma between entries
  (lines 140-147);
- `undefined`/function/symbol: 4 (line 154), though a JSON object omits them.

For the plain, acyclic JSON the tool handlers return, the estimate is therefore
an upper bound on `Buffer.byteLength(JSON.stringify(value))`, and the early
`limit + 1`/early-return paths (lines 136, 138, 156) only make it more
conservative. `boundToolResultData` additionally re-checks the real byte length
after serializing (`dispatcher-transcript.ts:249-261`), so an over-estimate can
only cost CPU, never a wrong truncation decision. The unit contract is covered
by `tests/unit/runner/dispatcher-transcript.test.ts` ("estimates multibyte
strings conservatively", lines 32-37) - read, not run.

## What is broken or missing for an AI agent

### F11 (Low) - Two accounting edges weaken the "under estimate implies under limit" proof

Evidence, source-verified:
- **`toJSON` under-count.** The walker sizes objects from
  `Object.entries(current)` (`dispatcher-transcript.ts:145-150`). A value with a
  `toJSON` method (the canonical example is `Date`) has no enumerable own
  properties, so it is counted as `{}` (2 bytes) while `JSON.stringify` calls
  `toJSON` and can emit an arbitrarily longer string. A `Date` alone
  under-counts by ~24 bytes. `toJSON` does not exist anywhere under
  `src/farmbench` today (`grep toJSON src/` returns nothing) and no `new Date(`
  is constructed under `src/farmbench/tools/`, so this is latent rather than
  live. But nothing in `boundToolResultData`'s contract requires JSON-plain
  input, and tool data is typed `unknown`.
- **Shared references are treated as cycles.** `seen` is a single `WeakSet` for
  the whole traversal rather than the current path
  (`dispatcher-transcript.ts:123, 138-139`). A DAG that references the same
  object twice returns `limit + 1` and forces a full serialization. That is
  safe (the real byte check still runs at lines 260-261) but it defeats the
  "avoid serializing every read just to size it" purpose for shared subtrees.

Impact on the agent: in both cases the failure mode is benign today - the
serialize-and-recheck path decides correctly. The concern is that the
documented guarantee rests on an implicit "plain JSON only" assumption that is
not asserted at the boundary.

## How to fix

1. In `estimateJsonBytes`, special-case values whose prototype has an own
   `toJSON` (or simply treat any non-plain prototype as `limit + 1`, matching
   `canonicalStringify`'s rejection of non-plain prototypes), so the estimator
   can only over-count.
2. Replace the global `seen` set with path tracking (add on descent, delete on
   ascent) or a `WeakSet` of *active* ancestors, so a shared reference is
   counted twice like `JSON.stringify` does instead of being mistaken for a
   cycle.
3. Add a unit case for a shared-reference DAG asserting it is *not* reported as
   a cycle, and a `Date` case asserting the estimate is at least the serialized
   length.
