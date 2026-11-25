# Step 6 — Validation (what actually runs here)

The prompt asks for `lat check`, `bun test`, and `bun run types` until no unreferenced spec or
dangling code reference remains. In this environment the `lat` gate is unavailable, so the
spec-side conclusions were verified by direct source scan; verbatim outputs are in
[validation-evidence.md](validation-evidence.md).

## Command results

| Command | Result | Evidence |
|---|---|---|
| `lat check` (lat_* plugin tool) | **UNAVAILABLE** — returns `Check failed` (empty stdout/stderr; `lat` binary not on PATH) | V-01 |
| `lat_locate "tests.md"` / `"unit-core"` / `"Determinism"` | **UNAVAILABLE** — `No sections matching query.` | V-02 |
| `lat_section "tests#Test specifications"` / `lat_refs "tests.md"` / `lat_search …` | **UNAVAILABLE** — `Section not found.` / `No references found.` / `No results found.` | V-03 |
| `bun run types` (`tsc --noEmit`) | **PASS**, exit 0 | V-04 |
| `bun test tests/unit/p0-canonical-persistence.test.ts tests/unit/validity/release-verifiers.test.ts` | **PASS** — 12 pass, 0 fail (33 expect calls), exit 0 | V-05 |
| `bun test tests/golden` | **PASS** — 5 pass, 0 fail (9 expect calls), exit 0 | V-06 |
| `bun test tests/unit/agent-readiness-v2-crossfile.test.ts --seed 1` | **PASS** — 13 pass, 0 fail (55 expect calls), exit 0 (prior audit's failure is fixed) | V-07 |
| `bun test --seed 1` (full suite, `timeout 280`) | **TIMEOUT** — exit 124; only `bun test v1.3.14 (0d9b296a)` emitted, no summary | V-08 |
| `git status --short` | **BLOCKED** — `fatal: detected dubious ownership in repository at '/workspace/farmer-bench'`; git config was **not** changed | V-09 |
| `grep` / Python source scans | Confirmed 785 leaves exactly once, 0 unreferenced, 0 duplicate, 3 dangling, 34 cross-doc, 132 unlinked files / 365 groups | V-10 |

## Interpretation

- The only condition that would make `lat check` fail on the spec side (once the binary is
  restored) is **F-01's 3 dangling code refs**. There are no unreferenced or doubly referenced
  enforced leaves, no over-250-character leading paragraphs, and no missing `Covers` targets.
- `bun run types` and all targeted/golden test runs pass, so applying the additive spec fixes in
  step 3 should not require any assertion or type change. The full-suite timeout is an environment
  baseline issue (prior audit also observed crash/timeout), not evidence of a regression caused
  by these findings; the three affected files and the formerly failing file all pass in isolation.
- `bun run check` was not run to completion: it ends in `bun test`, which times out here (V-08).

## Required re-validation after a future implementation

1. Restore a working `lat` CLI / MCP endpoint (or replace the gate with a checked-in verifier script) and require `lat check` → 0 errors.
2. Re-run the manual coverage scan: expect 788 leaves, 788 leaf-refs, exactly one each, 0 dangling.
3. `bun run types`; `bun test tests/unit/p0-canonical-persistence.test.ts tests/unit/validity/release-verifiers.test.ts`; `bun test tests/golden`; then full `bun test --seed 1` on a host where the suite completes.
4. Re-run the unlinked-group scan and ratchet below 365 (F-02); confirm no new dangling refs are introduced.

No repository state was changed to make any check pass.
