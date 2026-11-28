# Step 2 — Return new state

State transitions already spread into new objects; this pass found no path that needed rewriting.

## Evidence

- **source-verified:** `src/farmbench/engine/state/types.ts#FarmState` is the compatibility hub; per-domain seams (`state-seams.md`) own their shapes and are re-exported through it. Field order is stable because spreads preserve key insertion order.
- **source-verified:** `src/farmbench/runner/dispatcher.ts:378-389` (session creation) and `src/farmbench/runner/session-snapshot.ts:93-98` (conditional spreads) use `{...state, ...(cond ? {key: value} : {})}` form.
- **source-verified:** `lat.md/design-decisions.md:27-33` now describes immutable state, the NAV identity cache, and the `stateHash` path truthfully; the previous "snapshot caches the whole snapshot" overstatement is **resolved** by the doc rewrite.

## Proposed work

None. Preserve the conditional-spread form in any future rewrite; never assign into a nested state object under an existing root identity.
