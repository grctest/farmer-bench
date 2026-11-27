# Findings and fixes — architecture boundary repair

Severity-ranked, proposals only. No repository file was changed.

## F1 — HIGH — 71-module runtime import cycle contradicts documented acyclicity

**Evidence (source-verified + runtime-probed):** `bun run cycles` EXIT=1, SCC of 71 modules under `src/farmbench/engine/**` (including `state/invariants.ts`, `spatial/grid-tick.ts`, `spatial/kernels.ts`, `finance/transfers-night.ts`). A minimal value-import cycle: `src/farmbench/engine/forage.ts:20` imports `harvestQualityOverlay` from `crop-quality.ts`; `src/farmbench/engine/crop-quality.ts:22` imports `FORAGE_STORAGE` from `forage.ts`. `lat.md/design-decisions.md:75-81` says "The runtime import graph in `src/` is acyclic"; `scripts/check-import-cycles.ts` is supposed to enforce it on every `check`. `bun run check` currently exits 1 earlier at `file-size`, masking the cycle.

**Exact fix:** apply the sanctioned leaf relocation in [step-3](step-3-apply-fix.md): move `FORAGE_STORAGE`, `FORAGE_STORAGE_CAPACITY_KG`, `ForageStorageId` and `isForageStorageId` from `forage.ts:101-137` into a new leaf `src/farmbench/engine/forage-constants.ts`; re-export from `forage.ts` so `api:check` and callers are unchanged. Then continue shrinking the SCC edge by edge, using `LivestockHerdTickContext` (`livestock-tick.ts:148,175`) or `TickSystemContext` (`tick.ts:49-53`) for owner-module functions instead of reverse imports. Validate with `bun run cycles` after each removal, then golden/reference/API gates. Do not reorder `CANONICAL_SYSTEM_ORDER`.

## F2 — HIGH — `bun run check` fails on a stale file-size baseline, hiding other gates

**Evidence (runtime-probed + source-verified):** `bun run check` EXIT=1 at `bun run scripts/check-file-length.ts`: `src/farmbench/engine/observe-alerts.ts` has 2375 lines vs baseline 2374, `observe-views.ts` 3467 vs 3466 (`scripts/file-size-baseline.json:301-302`). `git diff` for both source files is empty, so the baselines are stale against committed code; two concurrent-agent `prompt_results/...` artifacts are also over the 1500-line cap (`scripts/check-file-length.ts:19`).

**Exact fix:** update the two baseline entries via the documented `--update` path, and shrink/exclude the two oversized audit artifacts. Then re-run `bun run check` to expose the next failing gate (currently `cycles`). Do not raise `MAX_LINES` or relax any check.

## F3 — MEDIUM — backup-artifact scan misses tracked `-tmp` files and the whole `tests/` tree

**Evidence (source-verified + runtime-probed):** `scripts/check-architecture.ts:118-125` globs `src/**/*` with regex `(?:\.new|\.bak|\.orig|\.save|\.tmp|~)$` and a single allowlisted `agronomy.ts.new`. Tracked files `src/farmbench/engine/scheduler/machine-capability.ts.rio-tmp`, `src/farmbench/engine/soil.ts.liv-rio-tmp` and `tests/unit/v6probe-tests.tmp` escape it; `bun run arch` still passes.

**Exact fix:** broaden the regex to `/(?:\.new|\.bak|\.orig|\.save|\.tmp|-tmp|~)$/` and scan `src/**/*` plus `tests/**/*` and `scripts/**/*`; keep the explicit allowlist for any fixture that intentionally uses one of those suffixes. Clean up the three tracked artifacts listed above in the same change.

## F4 — MEDIUM — stale gate claims in `lat.md`

**Evidence (source-verified):** `lat.md/code-quality-improvements.md:33` claims all 15 gates are green (false: cycles and check fail); `lat.md/design-decisions.md:75-81` claims acyclicity (false). `lat.md/architecture.md:7,15` and `lat.md/testing.md:45` accurately describe partial layer enforcement and should be kept.

**Exact fix:** after F1/F2 land and a green `bun run check` is observed, replace the two stale claims with the observed gate state and link `[[scripts/check-import-cycles.ts]]` as the enforcement authority. Do not record the cycle as "known and accepted" while the gate fails.
