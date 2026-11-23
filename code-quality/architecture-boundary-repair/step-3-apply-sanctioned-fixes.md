# Step 3 — Apply the sanctioned fixes (PROPOSED only)

> Read-only audit: nothing below was applied. Each item is the exact change to
> make in a later implementation pass. The rule from
> `lat.md/design-decisions.md#Cycle-free module graph` is followed: relocate the
> shared primitive to a leaf module or pass it through an existing context —
> never add a reverse or dynamic import to hide a cycle.

## P-01 — Relocate runner configuration vocabularies to leaf modules (E-01…E-03)

- Move the *shared primitives only* — the unions, frozen lists, and type guards —
  out of the runner modules into new leaves:
  - `src/farmbench/core/run-vocabulary.ts`: `ObservabilityLevel`,
    `OBSERVABILITY_LEVELS`, `isObservabilityLevel`, `PerturbationProfileId`,
    `isPerturbationProfile`, `Stance`, `STANCES`, `isStance`.
  - Keep the heavy behavior (`applyObservability`, `PERTURBATION_PROFILES`,
    `STANCE_DIRECTIVES`, `perturbationProfile`, `applyPromptPerturbation`,
    `translatePerturbedCall`) in `runner/observability.ts`,
    `runner/perturbation.ts`, and `runner/stance.ts`, importing the vocabulary
    from the leaf and **re-exporting** the moved names so public barrels remain
    unchanged.
  - Change `src/farmbench/settings.ts:7-15` to import the guards/constants/
    types from `./core/run-vocabulary.ts`. No change to any schema, env key,
    default (`'full'`, `'baseline'`, `'pragmatist'` in `resolveRunSettings`
    at `settings.ts:316-318`), or exported `FarmBenchSettings` /
    `ResolvedRunSettings` shape.

## P-02 — Relocate the two shared reads out of tools→runner/season (E-04…E-06)

- `runProvenanceFromState` (`src/farmbench/runner/run-provenance.ts`) reads only
  `FarmState` and engine state types. Move it and its pure helpers to a new
  engine leaf `src/farmbench/engine/provenance-shared.ts`; re-export from
  `runner/run-provenance.ts` for API stability. Change
  `tools/registry/foundation.ts:62` to import from `../engine/provenance-shared.ts`
  (usage stays at `foundation.ts:558` in `runConfigReport`).
- Move the season-manifest **path + type guard** (`seasonManifestPath`,
  `isSeasonManifestBundle`) from `src/farmbench/season/manifests.ts` into a new
  leaf `src/farmbench/persistence/season-manifest-read.ts`; keep heavy manifest
  hashing/writing in `season/manifests.ts` and re-export the two names. Change
  `tools/registry/foundation.ts:63-66` to import from
  `../persistence/season-manifest-read.ts` (usage at `:612,619` in `invokeE2`).
- Replace the implicit `loadSettings()` call at `foundation.ts:612` with a value
  supplied by the existing tool-registration context. If that seam does not yet
  exist, add a `dataDir` field to the `OrderedToolDefinition` build context in
  `src/farmbench/tools/registry.ts` and pass it from the CLI/ops surface;
  do **not** have the tool import `settings.ts` directly.

## P-03 — Relocate the CLI flag-table primitives to a leaf (E-07, E-08)

- Move `CliFlagSpec`, `parseCliOptions`, `parseCliOptionsCollecting`,
  `stringFlag`, `intFlag`, `enumFlag`, `switchFlag`, `repeatableStringFlag`, and
  `RepeatableCliFlagSpec` from `src/farmbench/cli/args.ts` into a new leaf
  `src/farmbench/core/cli-args.ts` (they depend on nothing but `node:` builtins).
  Leave `cli/args.ts` as a re-export barrel so `src/farmbench/cli.ts`,
  `providers/cli.ts:2`, and `season/cli.ts:4-12` keep their current import
  paths until callers are updated, then change the two cross-layer callers to
  the leaf directly. Error strings (`Unknown <command> option: ...`,
  `<flag> requires a value.`) must stay byte-identical because CLI tests assert
  them (`cli/args.ts:7-8`).

## P-04 — Make persistence depend on leaves, not on runner/engine values (E-09…E-11)

- Relocate the run-result record primitives used by
  `src/farmbench/persistence/run-manager.ts:5-14` (`createRunResultRecord`,
  `createSealedRunResultRecord`, `writeRunResultRecord`, and the `RunResult*`
  types) into a leaf `src/farmbench/persistence/run-result-record.ts`; have
  `runner/results.ts` re-export them so `[[lat.md/runner-internals#Runner internals#Results and provenance#createRunResultRecord]]` stays valid.
  `persistence/run-manager.ts` then imports from the leaf.
- Convert `persistence/run-manifest.ts:11` import of `runProvenanceFromState`
  to `engine/provenance-shared.ts` (P-02), removing the last persistence→runner
  value edge.
- `persistence/run-store.ts:8-9` imports `PHASES` from `engine/clock.ts` and
  scoring helpers from `engine/scoring.ts`. Extract the phase tuple into an
  existing engine leaf (`engine/clock-shared.ts`) and the pure score-shape
  helpers into a leaf, with re-exports from their owner modules. Keep
  `[[lat.md/persistence-formats]]` contracts and the snapshot hash unchanged.

## P-05 — Close the enforcement gaps (G-01…G-05)

- Extend `scripts/check-architecture.ts:34` from an engine-only, five-name rule
  into a general layer-direction table that rejects any import from a lower
  module to a higher layer according to
  `core < catalog < engine < {tools, runner} < {providers, season} < cli/public`,
  with persistence and validity declared cross-cutting and allowed to import
  only leaves. Include `season`, `validity`, and `cli` in the forbidden set when
  the source is `engine/**`.
- Teach `scripts/check-import-cycles.ts` to add edges from `CallExpression`
  nodes whose callee is `import` or `require` (currently only top-level
  `source.statements` are scanned at `:27-80`), so E-12-style dynamic edges
  participate in the SCC pass.
- Update `tests/unit/architecture.test.ts` to call the shared rule helper
  rather than duplicating the regex at `:10`, so the unit test and script
  cannot drift.
- Extend `scripts/check-orphan-modules.ts` beyond `engine/**` (`:29`) to the
  other layers, keeping the existing `state/`, `/index.ts`, and
  `@intentional-*` exemptions.

## Proposed AFTER graph

See [before-after-import-graph.md](before-after-import-graph.md#after-proposed-graph).
Net effect: all six "lower → higher" families become "both → leaf"; the
value-graph stays acyclic; no export names disappear from public barrels.

## Order of work

1. P-01, P-03 (pure leaf extractions, lowest risk).
2. P-02, P-04 (relocations with barrel re-exports; verify API manifest).
3. P-05 (tighten gates only after the code satisfies them, so the new gate
   starts green).
