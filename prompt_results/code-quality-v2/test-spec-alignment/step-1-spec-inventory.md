# Step 1 — Spec inventory

Every `lat.md/tests/*.md` leaf-bearing file now carries `require-code-mention: true` frontmatter, including the previously exempt `unit-engine.md`. All headings have a leading paragraph of at most 250 characters.

## Evidence

- **source-verified:** `lat.md/tests/unit-engine.md:1-3` now begins with `--- / lat: / require-code-mention: true / ---` followed by `# Engine unit tests`. The prior HIGH finding (largest spec file outside the gate) is **resolved**.
- **source-verified:** 16 of 17 files under `lat.md/tests/` carry the frontmatter; the exception is the index `lat.md/tests/tests.md`, which has no leaf sections (so `lat check` ignores it) but is described by `lat.md/testing.md:17,21` as if it carried the flag.
- **runtime-probed:** a local scan of all `lat.md/tests/*.md` headings found 0 sections without a leading prose paragraph and 0 paragraphs over 250 characters (wiki links excluded from the count). `unit-engine.md` contains 519 headings.
- **runtime-probed:** `node_modules/.bin/lat check` → `All checks passed in 33.1s`, EXIT=0.

## Proposed work

Keep the inventory as-is except for the index-frontmatter wording recorded in [findings-and-fixes.md](findings-and-fixes.md) (T1). Do not add or delete spec sections to manipulate the gate.
