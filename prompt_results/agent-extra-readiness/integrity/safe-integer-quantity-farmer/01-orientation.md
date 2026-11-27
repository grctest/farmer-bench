# Stage 1 — Orientation

## Question

Do observation tools surface quantities and money fields with their units before conversion?

## Evidence

- **Source-verified:** `src/farmbench/engine/observe.ts#buildObservation:2280-2286` (live at `:676`) exposes inventory/finance state; `src/farmbench/tools/input-schema-fallbacks.ts:439` (imported by `tools/registry.ts:12`) closes handler-key drift. Inventory lots carry `unit`, `productId`, `quantity` (`state/types.ts`); canonical units are listed in `src/farmbench/core/units.ts#CANONICAL_UNITS:13-17`.
- **Runtime-probed:** opening inventory `L-001..L-004` had integer quantities `1000, 2000, 1000, 1`.

## Verdict

**Works.** No finding at this stage.
