# Step 3 — Proposed optimizations (not applied)

## O1 — Make `canonicalHashCached` actually use the subtree cache — BLOCKED

**Files**: `src/farmbench/core/canonical.ts#canonicalHashCached`, `#canonicalStringifyCached`; `src/farmbench/runner/dispatcher.ts#createSession`.

Concrete change (when unblocked):

```ts
export function canonicalHashCached(value: unknown): string {
  return bytesToHex(sha256(UTF8.encode(
    `farmbench-canonical-json-v${CANONICAL_VERSION}\0${canonicalStringifyCached(value)}`)));
}
```

Then make `createSession` stop mutating `run.state.extendedSystems` in place (clone `run` and its `state` first), or invalidate `CANONICAL_STRING_CACHE` before a hash when in-place mutation is unavoidable. Without this, a hash taken before `createSession` can be stale.

**Do not** change `canonicalHash` itself — it is the uncached arbiter used by golden/reference checks.

## O2 — Wire `get_observation` to `cachedObservation`

**File**: `src/farmbench/tools/registry/observe.ts:306-323`.

Replace `buildObservation(state, {...})` with `cachedObservation(state, {...})`, then spread the result and add `rumours` as today. Keep the option set identical so the cache key (`seed`, `includeYesterday`, `navCents`, `rounds`, full transcript) is correct. Do not cache `rumours` — they are computed from `(seed, yearIndex, day)` and are cheap.

## O3 — Scratch buffer in RNG draw (low priority)

**File**: `src/farmbench/core/rng.ts#drawUniform`.

Use a module-scoped reusable buffer sized to the largest expected input (bounded by seed/stream/phase length guards), fill prefix + framed suffix each call, and hash exactly those bytes. Must be proven byte-identical against `uniform` golden vectors before adoption. If any framing changes, reject this optimization.

## O4 — Reject: removing per-tick invariant checks

Explicitly out of scope; it would change published failure behavior for speed.

## What was NOT changed

No source, test, config, or generated file was edited. These are implementation notes only.
