# Step 5 — Keep descriptions truthful

The enforced spec prose is accurate; one sentence in `lat.md/testing.md` still overstates where backlinks are placed, and the index is described as frontmattered when it is not.

## Evidence

- **source-verified:** `lat.md/testing.md:19` says "Each top-level `describe` carries a `// @lat:` backlink to its spec", but backlinks in practice sit at individual `test(...)` calls or at child `###` spec sections (e.g. `tests/unit/engine/agronomy-environment-depth.test.ts`, `tests/unit/engine/livestock-husbandry-cash.test.ts`).
- **source-verified:** `lat.md/testing.md:17,21` describe `require-code-mention: true` as present on every spec file "not just the index", implying `lat.md/tests/tests.md` carries it; it does not (line 1 is `# Test specifications`).
- **source-verified:** `lat.md/code-quality-improvements.md:33` now honestly records that `bun run check` exits 1 at `file-size` and `cycles` exits 1 — the prior "all 15 gates green" claim is **resolved**.

## Proposed work

Two wording-only edits (T1, T3 in [findings-and-fixes.md](findings-and-fixes.md)). Do not remove coverage or rewrite assertions; the spec bodies themselves remain truthful.
