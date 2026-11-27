# Step 5 — Cover the helpers

Prompt §3.5 asks for tests on extracted branches with existing `// @lat:` spec backlinks intact.

## Current test references (source-verified)

| Symbol | Direct test references found |
|---|---|
| `engine/crop-completion.ts#applyHarvestCompletion` | **none** (`grep -rl` over `tests/` returned no file) |
| `tools/registry/machinery.ts` `hire_contractor` handler | covered indirectly by machinery registry/entity-readiness suites; no direct symbol grep |
| `tools/registry-work-order-activation.ts#activateOperationWorkOrder` | `tests/unit/engine/scheduler-cert-matrix.test.ts`, `tests/unit/engine/scheduler-gate.test.ts`, several `tests/unit/entity-readiness/*` files |
| `tools/livestock/registry-livestock-sales.ts#sellLivestockProduct` | `tests/unit/entity-readiness/contractors-custom-hauling.test.ts` and related sales suites |
| `engine/bees.ts#createApiarySystem` | `tests/unit/engine/bees.test.ts` (backlink at :25) |
| `runner/dispatcher.ts#invokeToolCore` | no direct reference; guarded indirectly by dispatcher suites |

## Proposed coverage (text only; not applied)

1. Add a dedicated leaf spec for `applyHarvestCompletion` under `lat.md/tests/unit-engine.md` with a one-sentence description and `require-code-mention: true`; add exactly one `// @lat:` comment in the new test at the case covering each extracted branch (cover termination, stone-damage draw, three-ledger posting order, compaction key presence).
2. Extend `tests/unit/engine/bees.test.ts` with fixed-seed (`--seed 1`) assertions that the queen, spray-drift and winter-loss draws at :958/:1027/:1394 still consume the same addresses after `advanceOneColony` extraction; keep its existing backlink.
3. Extend the activation work-order suite with guard-order cases for all ten early returns (:158-264), including `MACHINE_OUT_OF_SERVICE` and the roll window.
4. For `invokeToolCore`, add guard-order tests if that function is ever split (out of scope for the 12 current violations, but the nearest dispatcher pressure point).
5. Do not create a free-floating test file without its spec leaf; `lat check` fails on an unreferenced spec or a dangling code mention (`lat.md/testing.md#Test specifications`).

## Blockers

`bun test`, `bun run test:coverage` and `lat check` as invoked by the project could not be run as a post-change check (`bun` missing). The repository-local `lat check` passed on the untouched tree.
