# Stage 6 — Ruleset gating

Question: are zone/cell overloads gated on a field carrying both a grid ref and zones, and is that requirement stated in agent-facing docs?

## What works

- **source-verified** `spatial/grid-tick.ts#gridTickEnabled` is the gate: it returns false for `standard` and otherwise requires a field with both a grid ref and zones (`lat.md/spatial-realism.md#Field zones` and the source comment).
- **source-verified** `applyGridTickToState` is called from the tick with that gate, so without both the grid path (and its per-cell burn) does not run; zones are materialized by `createFieldZones` and the grid by the grid world.
- **source-verified** `lat.md/spatial-realism.md` states the gate, and `lat.md/spatial-internals.md#Cell nutrient and spray health` states the per-cell scope.

## Gaps

- The requirement is documented in the internals/realism docs; the agent-facing tool descriptions for fertilize/spray do not say that per-cell burn only applies when the field has both zones and a grid (so a field without zones silently uses the scalar burn, which is the same formula at whole-field scope).
- The `standard` branch in `gridTickEnabled` is legacy: `resolveRunConfig` forces one realism ruleset, so the branch is effectively unreachable from public runs.

## Fix

- Add the sentence "cell-level burn requires a zoned field with a grid" to the fertilize/spray tool descriptions, and drop or document the `standard` branch.
