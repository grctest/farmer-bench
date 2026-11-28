# Step 2 — Classify the seam

The surviving assertion sits on a closed lookup seam, not an open bag, so a local `undefined` guard is enough; no interface needs widening.

## Evidence

- **source-verified:** `lotFor` in `src/farmbench/tools/registry/quotes.ts` returns a single lot record or `undefined`; `input` is read through `asRecord(args)` (an open bag) but `lotFor` performs the narrowing internally.
- **source-verified:** `lat.md/design-decisions.md:87` records the rule: open bags use bracket access with `typeof`/`??` guards, never a non-null assertion; closed key sets are named fields on interfaces such as `TickSystemContext` and `FinanceNightContext`.
- **source-verified:** both closed context interfaces exist — `src/farmbench/engine/tick.ts#TickSystemContext` and `src/farmbench/engine/finance/night-context.ts#FinanceNightContext`.

## Proposed work

Replace the assertion with `const lot = lotFor(state, input); const lots = lot === undefined ? state.inventory : [lot];`. This is a closed-seam narrowing, not a schema change; runtime behavior is unchanged (the documented fallback to all inventory rows stays).
