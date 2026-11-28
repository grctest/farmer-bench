# Step 3 — Fix missing links

No enforced spec leaf is missing a code reference, so there is nothing to add or move under the gate. The only linkage issue is a naming-consistency one.

## Evidence

- **runtime-probed:** `lat check` reports no missing leaves across the 16 frontmattered spec files.
- **source-verified:** 37 comments still use the short form `[[unit-engine#<leaf>]]` instead of the stable three-part form `[[unit-engine#Engine unit tests#<leaf>]]` (e.g. `tests/unit/engine/consultation.test.ts:43`, `tests/unit/engine/farm-plan.test.ts:34`, `tests/unit/manure-fixes-settlement.test.ts:74`). Both forms resolve today; the short form breaks silently if the root heading is ever renamed.

## Proposed work

Normalize the 37 short-form targets in test code without changing placement, alias, or assertion. Severity LOW; see T2 in [findings-and-fixes.md](findings-and-fixes.md).
