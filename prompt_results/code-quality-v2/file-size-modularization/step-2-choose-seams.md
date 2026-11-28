# Step 2 — Choose seams

Existing seams that a zero-behavior-change split should follow: [source-verified]

- **Per-group registry files** — 97 sibling files under `tools/registry/` are the established pattern; `registry/machinery.ts` (3164) still bundles contractor/auction/configure/repair handlers.
- **Observation slices** — `engine/observe-views.ts` (3521) already exposes `buildSalesObservationSlices` (`:601`) and `buildObservationTail` (`:2727`) as distinct blocks with their own derivation order. `lat.md/architecture.md:15` states observation reads settled state and engine must not import it.
- **Completion kinds** — `engine/crop-completion.ts` (2823) mixes completion kinds; `applyHarvestCompletion` (`:1438`, 1193 lines) is a self-contained contract with a `stones.damage` draw at `:2448`.
- **Leaf modules** — `engine/lease-shared.ts`, `engine/livestock-constants.ts`, `tools/registry/info-common.ts` are established dependency-free homes for shared primitives.

Dependency direction from `lat.md/architecture.md` and `scripts/check-architecture.ts#LAYER_ORDER`: catalog → engine → tools/runner → providers/season; persistence below engine. New modules must not introduce an upward edge. [source-verified / committed-artifact]
