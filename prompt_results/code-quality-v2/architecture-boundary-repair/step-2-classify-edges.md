# Step 2 — Classify edges

The reported failures split into one true layer violation, one unwired module, one 71-module runtime cycle, and one backup-artifact scan blind spot.

## Evidence

- **source-verified:** `src/farmbench/engine/livestock/call-vet.ts:1-12` imports `ToolInvocationContext` and `ToolInvocationResult` as types from `../../tools/registry-types.ts`. The engine denylist (`scripts/check-architecture.ts:49-57`) forbids the `tools` segment even for type-position specifiers. The same file is the sole orphan.
- **source-verified:** minimal value-import cycle — `src/farmbench/engine/forage.ts:20` imports `harvestQualityOverlay` from `crop-quality.ts`; `src/farmbench/engine/crop-quality.ts:22` imports `FORAGE_STORAGE` from `forage.ts` (`forage.ts:101`). The proposed leaf `forage-constants.ts` exists but currently holds only `FORAGE_TEST_TURNAROUND_DAYS`, not `FORAGE_STORAGE`.
- **source-verified:** `scripts/check-architecture.ts:118-121` uses regex `(?:\.new|\.bak|\.orig|\.save|\.tmp|~)$` and globs only `src/**/*`. Tracked artifacts that escape it: `src/farmbench/engine/livestock-value.ts.liv-rio-tmp`, `src/farmbench/engine/scheduler/machine-capability.ts.rio-tmp`, `src/farmbench/engine/soil.ts.liv-rio-tmp`, `tests/unit/v6-observation-schema.test.ts.rio-tmp`, `tests/unit/v6probe-tests.tmp` (committed-artifact via `git ls-files`).
- **source-verified:** sanctioned leaf modules are present — `lease-shared.ts`, `livestock-constants.ts`, `labour-ramp.ts`, `compliance-constants.ts`, `system-seed.ts`, `tools/registry/info-common.ts`. `LivestockHerdTickContext` at `livestock-tick.ts` is the context-injection pattern.

## Proposed work

Apply the three sanctioned repairs in [step 3](step-3-apply-sanctioned-fixes.md) and widen the backup scan. Keep exported names reachable from the same barrels.
