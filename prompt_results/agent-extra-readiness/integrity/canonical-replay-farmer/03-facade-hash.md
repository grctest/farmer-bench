# Stage 3 — Facade hash

**Design claim.** `lat.md/provenance-integrity.md#Canonical hashing`: `stateHash` hashes whole farm state and should delegate to canonical hashing with no divergent path.

**Source-verified implementation.** `src/farmbench/engine/facade.ts#stateHash` (`:397-399`) is a one-line delegate: `return canonicalHashCached(state);` — and `canonicalHashCached` (`core/canonical.ts:53-55`) is itself `return canonicalHash(value);`. There is no alternate serializer, no cache identity check, and no environment-dependent input. `snapshot` (`:385-393`) calls `stateHash(run.state)` and pairs it with `navSnapshot(run)` (`:372-383`), whose basis is `isBankrupt(run.state) ? 'forced' : 'holding'` (`:375`).

**Live callers of `stateHash`.** `engine/nightly-harness.ts:188,206` (determinism and snapshot-hash checks), `season/attempt.ts:239,610,682`, `runner/scripted.ts`, `public/engine.ts:849`, `public/engine-core.ts:80`. The persisted snapshot hash (`snapshot-storage.ts:72-73`) uses the same primitive directly: `sha256HexUtf8(canonicalStringify(state))` — same bytes, with the version prefix omitted but the underlying canonical string identical (see note below).

**What works.** The facade hash is a pure delegate; two equal states always produce equal hashes, and an in-place mutation is visible.

**What is broken/missing.** Two hash *families* coexist: `canonicalHash` prefixes `farmbench-canonical-json-v1\0` (`core/canonical.ts:41`), while persisted snapshot/opening hashes use bare `sha256HexUtf8(canonicalStringify(state))` (`snapshot-storage.ts:73`, `run-store.ts:864`). The docs state this explicitly (`provenance-integrity.md:7`), so it is not a divergence in bytes, but a caller comparing a manifest `stateHash` to a persisted snapshot `state_hash` directly will get different values. There is no shared comparison helper.

**Fix.** Add `canonicalStateDigest(state)` that produces the persisted form and use it in both places, or document a `hashDomain` field alongside every stored hash and validate it on read.

**Evidence class:** source-verified. No runtime probe run.
