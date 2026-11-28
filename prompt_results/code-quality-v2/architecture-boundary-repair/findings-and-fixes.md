# Findings and fixes — architecture boundary repair (current source)

Severity-ranked proposals only. No repository file was changed. Resolved items are listed at the end.

## A1 — HIGH — 71-module runtime import cycle still fails the gate

**Evidence (source-verified + runtime-probed):** `bun run cycles` EXIT=1 with `import cycle (71 modules)` under `src/farmbench/engine/**`. Minimal value cycle: `src/farmbench/engine/forage.ts:20` imports `harvestQualityOverlay` from `crop-quality.ts`; `src/farmbench/engine/crop-quality.ts:22` imports `FORAGE_STORAGE` from `forage.ts:101`. The previously proposed fix has **not** landed: `forage-constants.ts` exists but contains only `FORAGE_TEST_TURNAROUND_DAYS`.

**Exact fix:** move `FORAGE_STORAGE`, `FORAGE_STORAGE_CAPACITY_KG`, `ForageStorageId`, `isForageStorageId` into `src/farmbench/engine/forage-constants.ts`, re-export from `forage.ts`, and point `crop-quality.ts:22` at the leaf. Continue reducing the SCC edge by edge using `LivestockHerdTickContext`/`TickSystemContext` instead of back-imports. Re-run `bun run cycles` after each removal; keep `CANONICAL_SYSTEM_ORDER` unchanged.

## A2 — HIGH — new engine→tools import and orphan in `call-vet.ts`

**Evidence (source-verified + runtime-probed):** `src/farmbench/engine/livestock/call-vet.ts:1-12` imports `ToolInvocationContext` and `ToolInvocationResult` as types from `../../tools/registry-types.ts`, which the engine denylist forbids (`scripts/check-architecture.ts:49-57`). `bun run arch` EXIT=1 names this edge; `bun run orphans` EXIT=1 names the file as having no consumer. The unit test `tests/unit/architecture.test.ts:37` also fails on this edge.

**Exact fix:** define minimal structural result/context types in an engine-local leaf (or inline in the file) instead of importing from `tools`; wire `callVetLivestock` into a livestock-care caller or barrel so the module is reachable. Preserve the returned literal codes and data shape. Do not add a dynamic import or reverse edge.

## A3 — HIGH — aggregate gate stopped by size ratchets

**Evidence (runtime-probed):** `bun run check` EXIT=1 at `file-size`: 12 source files grew past `scripts/file-size-baseline.json` entries (e.g. `observe-views.ts` 3521 vs 3467; `dispatcher.ts` 1741 vs 1697). `bun run function-size` EXIT=1 with 12 functions over 800 lines (e.g. `crop-completion.ts#applyHarvestCompletion` 1193 lines). `bun run check` therefore never reaches `arch`/`cycles`.

**Exact fix:** refresh baselines via the documented `--update` path and split the over-limit functions into leaf modules. Do not raise `MAX_LINES` (1500) or `MAX_FUNCTION_LINES` (800).

## A4 — MEDIUM — backup-artifact scan has blind spots

**Evidence (source-verified + committed-artifact):** `scripts/check-architecture.ts:118-121` regex `(?:\.new|\.bak|\.orig|\.save|\.tmp|~)$` on glob `src/**/*` misses `-tmp` suffixes and the `tests/`/`scripts/` trees. Tracked escapees: `engine/livestock-value.ts.liv-rio-tmp`, `engine/scheduler/machine-capability.ts.rio-tmp`, `engine/soil.ts.liv-rio-tmp`, `tests/unit/v6-observation-schema.test.ts.rio-tmp`, `tests/unit/v6probe-tests.tmp`.

**Exact fix:** broaden the regex to include `-tmp`, scan all three trees, keep a narrow allowlist for intentional fixtures, and remove the five tracked artifacts.

## Resolved since the previous audit

- **HIGH — docs claim acyclicity / all gates green:** **resolved**. `lat.md/design-decisions.md:77` now states the graph is not acyclic and records the 71-module SCC; `lat.md/code-quality-improvements.md:33` records the red `file-size` and `cycles` gates. Do not reintroduce the old claim.
- **Sanctioned leaf modules:** `lease-shared.ts`, `livestock-constants.ts`, `labour-ramp.ts`, `compliance-constants.ts`, `system-seed.ts`, `tools/registry/info-common.ts` all exist; the pattern is available for the proposed repairs.
