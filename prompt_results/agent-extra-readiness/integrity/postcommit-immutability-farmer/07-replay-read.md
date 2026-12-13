# Stage 7 - Replay read

Confirm a reload of committed state reproduces the original rows exactly.

## What works

- Snapshot reads canonicalize the decoded state and verify its digest (`snapshot-storage.ts:328-350`), so a reload that reproduces the same state gets the same hash; a differing state cannot masquerade as the original.
- Canonical JSON is key-order independent (`core/canonical.ts#compareCodeUnits`), so a JSON round-trip that reorders keys still verifies.
- `restoreRun` clones with `structuredClone` and re-validates (`facade.ts:260-288`), so a restored run is isolated from the caller's snapshot and hub-valid.
- The immutable opening state is kept in its own table (`run_opening`, migration v8), so retention cannot rewrite the scoring baseline (`lat.md/persistence.md#Run store`).

## What is missing

- `P-03` (Low): "replay converges" holds for identical replay. After `truncateRunAfter`, content-addressed rows are intentionally retained, so a *divergent* replay that reuses a posting id with different content is rejected as "changed after commit" rather than starting fresh. That is the correct immutability choice, but the docs' convergence wording could mislead an operator into expecting any replay to succeed.
- Legacy null-hash rows replay unverified (`P-02`).

## Exact fix

Document that only identical replay converges (or namespace posting ids by attempt), and backfill legacy hashes.

## Verdict

Functional for identical replay.
