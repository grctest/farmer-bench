# Step 4 — Split over-broad specs

No over-broad enforced spec was found in this pass. The largest spec file (`unit-engine.md`, 519 headings) is already split to leaf granularity, and each leaf resolves to exactly one code reference.

## Evidence

- **runtime-probed:** 791 distinct spec-file targets cited by 884 comments across 421 test files; 0 targets duplicated.
- **runtime-probed:** all `lat.md/tests/*.md` headings pass the ≤250-character leading-paragraph rule, so no leaf needs a split for description quality.

## Proposed work

None. If a future test group covers several distinct behaviours under one leaf, split it into focused leaves and move the `// @lat:` comment to the covering test — but do not split solely to increase section count.
