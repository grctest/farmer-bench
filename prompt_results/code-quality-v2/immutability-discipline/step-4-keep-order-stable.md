# Step 4 — Keep order stable

Canonical field order is unchanged; no rewrite in this pass reordered keys or array elements.

## Evidence

- **source-verified:** `src/farmbench/core/canonical.ts:181` `compareCodeUnits` sorts object keys, Map keys and Set values by UTF-16 code units; insertion order of `FarmState` spreads is preserved by JavaScript semantics.
- **source-verified:** `lat.md/design-decisions.md:35-41` fixes night-finance order, canonical system order and evidence sorting; none of the proposed immutability edits touches them.
- **runtime-probed:** the fixed-seed replay probe (determinism audit) produced 13/13 identical dated hashes across two runs, showing current ordering is stable.

## Proposed work

None. Do not reorder keys or arrays during any future immutability refactor; hash order is observable.
