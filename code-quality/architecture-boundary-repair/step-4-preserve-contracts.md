# Step 4 — Preserve contracts (PROPOSED guards)

Every proposed repair must leave these observable contracts unchanged. This
page records the checks to run after implementation; none were applied here.

## Public API and barrels

- `src/farmbench/public/ops-config.ts:7-8` re-exports `FarmBenchSettings`,
  `FarmBenchEnvironment`, `resolveSeed`, `resolveRunSettings`, and `loadSettings`
  from `settings.ts`. P-01 must keep those names and their shapes.
- `src/farmbench/public/ops-runner.ts:180` re-exports `runProvenanceFromState`
  (P-02); `:212` re-exports `isStance` (P-01).
- `src/farmbench/public/ops-season.ts:55` re-exports `seasonManifestPath` (P-02).
- `scripts/generate-api-manifest.ts --check` currently reports
  `public API manifest matches 1000 exports`. After relocation the count must
  remain 1000: each moved symbol must be re-exported by its old owner module.
- `src/farmbench/index.ts` and `src/farmbench/public-engine.ts` barrel structure
  must stay intact; do not introduce a new top-level barrel entry merely for a
  leaf module.

## Tool registry and canonical order

- `src/farmbench/tools/registry.ts:187` spreads `foundationToolEntries`
  (`tools/registry/foundation.ts:790`). P-02 must not change tool names, aliases,
  phases, or `OrderedToolDefinition` order.
- `src/farmbench/engine/tick.ts#CANONICAL_SYSTEM_ORDER`,
  `#assertSameSystemSet`, and `engine/systems.ts#standardSystemNames` define the
  system set; no system may be added, removed, or reordered by a relocation.
- The `LivestockHerdTickContext` seam (`engine/livestock-tick.ts:119,145,997`)
  must keep `updateLivestock` injected; P-02/P-04 must not convert it to an
  import.

## Determinism and storage

- Fixed seed 1 (`bun run farmbench smoke --seed 1`, `bun run farmbench run
  --seed 1`) must produce the same hashes. P-04 must not alter snapshot JSON
  shape (`persistence/persisted-json.ts`), `RunStore` hash verification
  (`persistence/run-store.ts`), or `SCHEMA_VERSION` (`version.ts`).
- `bun run golden` currently passes 5/5 tests; it must continue to pass
  unchanged. A golden hash change would mean a physics or ordering change,
  which is out of scope per the prompt's scope guardrails.
- `bun run reference:check` currently reports
  `Reference year verified (3 seeds, 1 fields, 12 scenarios)`; that artifact
  must not drift.

## Error vocabulary

- `cli/args.ts:7-8` documents that tests assert exact error strings. P-03 must
  preserve `Unknown <command> option: ...`, `<flag> requires a value.`, and the
  settings validation messages at `settings.ts:108-111,180-183,190-193`.

## Gate baselines to keep green

- `bun run arch` → `Architecture boundaries passed (281 engine file(s)).`
- `bun run cycles` → `No runtime import cycles found`
- `bun run orphans` → `Orphan-module check passed (281 engine files).`
- `bun run api:check` → `public API manifest matches 1000 exports`
- `bun run check` structure gates (lint, file-size, function-size, types,
  unused-exports, floating-promises, catalog, realities, checklist, security,
  methodology, release, reference) must remain at their current pass state.
