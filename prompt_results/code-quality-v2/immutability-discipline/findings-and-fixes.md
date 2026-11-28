# Findings and fixes — immutability discipline (current source)

Severity-ranked proposals only. No repository file was changed. Resolved items are listed at the end.

## I1 — MEDIUM — stale test expects in-place session mutation of `run.state`

**Evidence (runtime-probed + source-verified):** `tests/unit/p0-canonical-persistence.test.ts:43-48` calls `createSession(run)` and asserts `stateHash(run.state)` changed:
```
const before = stateHash(run.state);
createSession(run);
expect(stateHash(run.state)).not.toBe(before);
```
It fails with both sides equal to `e79a6f4c…`. `src/farmbench/runner/dispatcher.ts:378-389` now builds an immutable copy of the state with `marketRhythm: {appliedReports: []}` added, so `run.state` is deliberately unchanged; `lat.md/design-decisions.md:33` documents this as an immutable copy. The test encodes the old bug.

**Exact fix:** replace the assertion with two checks:
```
const session = createSession(run);
expect(stateHash(run.state)).toBe(before);
expect(stateHash(session.run.state)).not.toBe(before);
```
This keeps hash-freshness coverage while asserting the immutable-copy contract. Do not change `createSession` to mutate `run.state` to satisfy the old test.

## I2 — MEDIUM — envelope hash cache relies on an unenforced nested-immutability contract

**Evidence (source-verified):** `src/farmbench/runner/dispatcher.ts:583-585` computes `envelopeStateHash` through `canonicalStringifyCached` (identity-keyed subtree WeakMap at `core/canonical.ts:25-27`), and `snapshotCached` (`:590-612`) keys the cached snapshot only on `session.run.state` identity. If any handler mutated a nested object under the same root in place, subsequent envelopes would reuse stale subtree strings. Step 1 found 0 current in-place state writes, so this is a latent invariant; no regression test exercises it.

**Exact fix:** either (a) change `envelopeStateHash` to use non-cached `canonicalStringify` (cost: extra serialization on the envelope path), or (b) add `tests/unit/runner/envelope-cache.test.ts` that clones a state, mutates a nested field, and asserts `stateHash`/envelope hash changes, then keep the cache only if the test passes. Do not change canonical bytes, field order, or tool result codes.

## I3 — LOW — no current mutation sites or canonical-shape violations

**Evidence (runtime-probed + source-verified):** 0 direct `state.<field>.push/splice/...` sites and 0 direct field writes in `src/farmbench/engine/**`; conditional spreads at `dispatcher.ts:638-647` and `session-snapshot.ts:93-98` omit absent keys; the fixed-seed replay probe matched 13/13 dated rows. `bun run golden` is red only at the catalog-hash assertion, not at a state-shape assertion.

**Exact fix:** none now. Preserve `{...state, ...(cond ? {key: value} : {})}` in future rewrites and re-run golden + reference checks. Never write an absent key as `undefined`.

## Resolved since the previous audit

- **LOW — `snapshot()` does not cache the whole snapshot as documented:** **resolved**. `lat.md/design-decisions.md:31-33` now states that only NAV is cached by identity in `NAV_CACHE`, and that `stateHash` recomputes through the identity-keyed subtree cache in `canonicalHashCached`. The documentation no longer claims a whole-snapshot cache.
- **LOW — conditional key omission guardrail:** confirmed healthy; no violation, no change required.
