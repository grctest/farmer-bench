# Canonical hashing

Canonical digests are stable across equal states; the earlier identity-cache staleness report is fixed.

- **S** `src/farmbench/core/canonical.ts#canonicalHash` canonicalises key order before hashing; `src/farmbench/engine/facade.ts#stateHash` uses `#canonicalHashCached`, and `#snapshot`/`#navSnapshot` use identity-keyed caches for NAV. `lat.md/provenance-integrity.md#Canonical hashing` and `lat.md/state-model.md#Canonical envelopes` are the design contract.
- **R** `createRun({seed:'1'})` → `stateHash = 09ca647bb41fbcf6…`; after `createSession(run)` mutates `extendedSystems.marketRhythm`, a fresh `canonicalHash(run.state)` equals the new `stateHash` (`99ff83615bcb6e16…`), i.e. **no stale digest**. Before-session and after-session digests differ because the state genuinely changed, not because of a cache miss. **STALE:** earlier H1 ("stateHash can report a stale digest after createSession") no longer reproduces.
- **S** `src/farmbench/engine/facade.ts#snapshot` (`:385`) returns `{clock, stateHash, navCents, navBasis}`; `stateHash` (`:397`) documents that it uses the uncached root hash. `canonicalHash` still throws a raw `TypeError` for nested `undefined` values; dispatcher `stripUndefinedValues`/`idempotencyKey` mitigate at the boundary (Low finding DA-3).
- **R** the 1,460-tick seed-1 no-op and `runScriptedFarmYear('1'|'2')` reproduced the committed hashes `26d5020f…` and `6049230f…`/`5d97fa92…`.

Verdict: canonical identity is sound in this tree; no cache invalidation defect reproduced.
