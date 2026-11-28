# Step 1 — Collect violations

All three structural gates fail on current source, and the aggregate `check` stops even earlier at `file-size`.

## Evidence

- **runtime-probed:** `bun run arch` EXIT=1 — `Forbidden engine dependency in src/farmbench/engine/livestock/call-vet.ts: ../../tools/registry-types.ts` (`scripts/check-architecture.ts:132`).
- **runtime-probed:** `bun run orphans` EXIT=1 — `Modules with no consumer: engine/livestock/call-vet.ts`.
- **runtime-probed:** `bun run cycles` EXIT=1 — `import cycle (71 modules)` under `src/farmbench/engine/**`, including `state/invariants.ts`, `spatial/grid-tick.ts`, `spatial/kernels.ts`, `crop-quality.ts`, `forage.ts`.
- **runtime-probed:** `bun run check` EXIT=1 at `bun run file-size` before reaching these gates. `function-size` also fails with 12 functions over the 800-line cap.
- **runtime-probed:** a targeted replay of the architecture rule over 309 engine files found exactly 1 violating import edge (the `call-vet.ts` one).

## Proposed work

Record each offending edge (see [before-after-import-graph.md](before-after-import-graph.md)), then apply the sanctioned fixes in steps 2–3. Do not reorder `CANONICAL_SYSTEM_ORDER` or change public API shape.
