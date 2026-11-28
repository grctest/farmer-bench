# Step 2 — Code coverage

Each enforced spec leaf is cited exactly once, and no spec-file target is referenced more than once. `lat check` is therefore a meaningful gate again.

## Evidence

- **runtime-probed:** 884 `// @lat:` comments across 421 test files; 791 distinct spec-file targets cited.
- **runtime-probed:** 0 spec-file targets (`lat.md/tests/*` names) are cited by more than one comment. Duplicate-looking targets such as `land-water#...` or `crops#...` point at design docs, which are not `require-code-mention` leaves and are unaffected by the gate.
- **runtime-probed:** only 1 `@lat:` comment appears within the first five lines of a test file (`tests/unit/w1-breedable-feedlot.test.ts:5` → `livestock-systems#Advanced reproduction`); it is a design-doc link, not a spec leaf, so top-of-file-only spec markers are effectively absent.
- **runtime-probed:** `lat check` EXIT=0 (no unreferenced spec, no dangling code reference).

## Proposed work

No coverage repair is required. Preserve the existing one-comment-per-leaf placement; any new test group must land its spec and backlink in the same change.
