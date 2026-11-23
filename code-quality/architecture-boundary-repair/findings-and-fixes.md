# Findings and fixes — architecture boundary repair

Severity-ranked findings from a **read-only, source-verified** audit of
FarmBench's module boundaries. Every import edge below was opened in source and
cross-checked with an independent TypeScript-AST census of all 574
`src/farmbench/**/*.ts` files and with `bun run arch`, `bun run cycles`,
`bun run orphans`, `bun run check`, `bun run golden`, and the architecture unit
test. **No repository file was changed.** "Fix" is the exact proposed change for
a later, explicitly authorized implementation pass. Cross-references point to
the stage documents in this folder.

## Summary table

| ID | Severity | Finding | Stage |
|---|---|---|---|
| F-01 | **High** | `check-architecture.ts` enforces only `engine/**` → five names, not the documented `catalog → engine → tools/runner → providers/season` direction; all 11 upward edges pass the gate. | 1, 2, 3, 6 |
| F-02 | **High** | Foundational `settings.ts` imports three `runner` modules as values (`isStance`, `isObservabilityLevel`, `isPerturbationProfile`, `STANCES`) — a latent cycle seed. | 1, 2, 3, 4, 5 |
| F-03 | **High** | `tools/registry/foundation.ts` reaches up to `runner/run-provenance.ts` and `season/manifests.ts`, and bypasses its build context by calling `loadSettings()` directly. | 1, 2, 3, 4 |
| F-04 | Medium-High | Shared CLI flag-table primitives live in `cli/args.ts` and are imported upward by `providers/cli.ts` and `season/cli.ts`. | 1, 2, 3, 5 |
| F-05 | Medium | Cross-cutting `persistence` imports higher-layer values from `runner/results.ts`, `runner/run-provenance.ts`, `engine/clock.ts`, and `engine/scoring.ts`. | 1, 2, 3, 4 |
| F-06 | Medium | `check-import-cycles.ts` ignores dynamic `import()`/`require()`; `validity/calibration.ts:163` is an invisible value edge. | 2, 3, 6 |
| F-07 | Low | `check-import-cycles.ts` omits `season`/`validity`/`cli` from the forbidden set and `check-orphan-modules.ts` covers engine only; `tests/unit/architecture.test.ts` duplicates the narrow regex. | 2, 3, 5 |
| F-08 | Info (works) | No active engine→outer edge, no runtime SCC, no orphan; documented leaf modules and `LivestockHerdTickContext` injection intact; arch, cycles, orphans, golden, and arch unit test all pass. | 1, 2, 6 |
| F-09 | Blocker (env) | `lat check` could not be validated (`lat_check` returns bare `Check failed`; no `lat` CLI available), and full `bun run check` did not finish within the 10-minute budget after one unrelated test failure. | 6 |

---

## F-01 — High — the gate enforces one rule, not the documented layer order

- **Evidence:** `scripts/check-architecture.ts:9` scans only
  `src/farmbench/engine/**/*.ts`; `:34` forbids only specifier segments
  `tools|providers|runner|observe|persistence`. `tests/unit/architecture.test.ts:10`
  mirrors that regex. `lat.md/architecture.md:11` documents a broader direction
  (`catalog → engine → tools/runner → providers/season`). All three gates pass
  (`Architecture boundaries passed (281 engine file(s)).`), while the AST census
  found 11 value edges that go from a lower/cross-cutting module to a higher one
  (E-01…E-11 in [step-1](step-1-collect-violations.md)).
- **Effect:** a change in `runner`, `season`, or `settings` can silently corrupt
  tools/persistence, and the architecture contract is enforced only for one of
  its four documented hops. `engine → season` would also pass, though that edge
  is 0 today.
- **Fix:** generalize `scripts/check-architecture.ts` into a layer-direction
  table (`core < catalog < engine < {tools, runner} < {providers, season} <
  cli/public`, persistence and validity as cross-cutting leaf-only consumers),
  extending the forbidden set with `season`, `validity`, and `cli` for engine
  sources. Replace the duplicated regex in `tests/unit/architecture.test.ts:10`
  with a call to the shared helper. Land the gate change only after F-02…F-05 so
  it starts green.

## F-02 — High — foundational settings imports runner values

- **Evidence:** `src/farmbench/settings.ts:7-15` imports
  `isObservabilityLevel`/`ObservabilityLevel` from `runner/observability.ts`,
  `isPerturbationProfile`/`PerturbationProfileId` from
  `runner/perturbation.ts`, and `isStance`/`STANCES`/`Stance` from
  `runner/stance.ts`. All are **value** imports used at `settings.ts:35,107,179,189`.
  `settings.ts` is imported by CLI (`cli/commands/*`), tools
  (`tools/registry/foundation.ts:67`), providers (`providers/cli.ts:3`), season
  (`season/cli.ts:21-26`), and public barrels (`public/ops-config.ts:7-8`).
  The reverse edge count (`runner → settings.ts`) is currently 0, so there is no
  SCC today.
- **Effect:** the foundational config module is only one import away from a
  `settings ↔ runner` runtime cycle. Any runner module that starts reading
  settings (a natural change) would break ESM initialization and fail
  `bun run cycles` — a boundary violation that should have been impossible by
  construction.
- **Fix:** create leaf `src/farmbench/core/run-vocabulary.ts` holding the four
  unions plus `OBSERVABILITY_LEVELS`, `STANCES`, `isObservabilityLevel`,
  `isPerturbationProfile`, `isStance`. Move only those primitives; keep
  `applyObservability`, `PERTURBATION_PROFILES`, `STANCE_DIRECTIVES`, and all
  transforms in their runner owners and re-export the moved names. Point
  `settings.ts:7-15` at the leaf. Defaults at `settings.ts:316-318` and the
  exported `FarmBenchSettings`/`ResolvedRunSettings` shapes must not change.
  Move the `@lat:` backlinks per [step-5](step-5-update-documentation.md).

## F-03 — High — a tool handler imports runner, season, and settings

- **Evidence:** `src/farmbench/tools/registry/foundation.ts:62` imports
  `runProvenanceFromState` from `runner/run-provenance.ts` (used at `:558` in
  `runConfigReport`); `:63-66` imports `isSeasonManifestBundle` and
  `seasonManifestPath` from `season/manifests.ts` (used at `:612` and `:619` in
  `invokeE2`); `:67` imports `loadSettings` and calls it at `:612`.
  `foundationToolEntries` is a static array (`:790`), so no tool context is
  threaded through `tools/registry.ts:187`.
- **Effect:** the tool layer depends on the two outermost layers and on the
  config root. A change to season manifest layout or runner provenance can
  change a tool's result, which is the exact cross-layer corruption the layer
  order exists to prevent.
- **Fix:** move `runProvenanceFromState` and its pure helpers to leaf
  `src/farmbench/engine/provenance-shared.ts` (it reads only `FarmState` and
  engine state types), re-exporting from `runner/run-provenance.ts`. Move the
  path builder + type guard to leaf
  `src/farmbench/persistence/season-manifest-read.ts`, re-exporting from
  `season/manifests.ts`. Repoint `foundation.ts:62-66`. Replace the direct
  `loadSettings()` call with a `dataDir` value supplied by the tool-registration
  context in `tools/registry.ts`; do not import `settings.ts` from a tool. Keep
  tool names, aliases, and `foundationToolEntries` order unchanged.

## F-04 — Medium-High — CLI argument primitives live above their consumers

- **Evidence:** `src/farmbench/cli/args.ts` (header at `:1-9`) owns
  `CliFlagSpec`, `parseCliOptions`, `stringFlag`, `intFlag`, `enumFlag`,
  `switchFlag`, `parseCliOptionsCollecting`, `repeatableStringFlag`.
  `src/farmbench/providers/cli.ts:2` and `src/farmbench/season/cli.ts:4-12` import
  these as values. `lat.md/cli-and-operations.md:11` documents the shared
  parser as a CLI concern.
- **Effect:** `providers` and `season` depend on `cli`, so the documented
  direction is inverted for the shared flag vocabulary; the parser cannot be
  reused by a non-CLI caller without dragging in the CLI layer.
- **Fix:** extract the primitives to leaf `src/farmbench/core/cli-args.ts`
  (they only use `node:` builtins). Leave `cli/args.ts` as a re-export barrel,
  then change `providers/cli.ts:2` and `season/cli.ts:4-12` to import from the
  leaf. Keep the exact error strings asserted by CLI tests (`args.ts:7-8`), the
  `@lat:` backlink at `args.ts:20`, and the wiki link
  `lat.md/cli-and-operations.md:11#parseCliOptions`.

## F-05 — Medium — persistence depends on runner/engine value implementations

- **Evidence:** `src/farmbench/persistence/run-manager.ts:5-14` value-imports
  `createRunResultRecord`, `createSealedRunResultRecord`,
  `writeRunResultRecord` (and types) from `runner/results.ts`; `:4` and `:15`
  type-import `ConductProfile` and `StewardshipReport`.
  `persistence/run-manifest.ts:11` value-imports `runProvenanceFromState` from
  `runner/run-provenance.ts`. `persistence/run-store.ts:8-9` value-imports
  `PHASES` from `engine/clock.ts` and scoring helpers from `engine/scoring.ts`.
  The reverse (runner→persistence) also exists at `runner/results.ts:30-31`,
  giving a **layer-level** two-way dependency (no module-level SCC: the cycle
  gate and the independent SCC pass both report 0). `lat.md/architecture.md:11`
  places persistence "below the engine so state writes never import observation
  views" — the literal observe import is absent, which is verified working.
- **Effect:** record construction and provenance semantics are owned by runner,
  so persistence cannot evolve independently; a future runner import of
  `persistence/run-manager.ts` would create a real module cycle.
- **Fix:** extract the record primitives into leaf
  `persistence/run-result-record.ts` with `runner/results.ts` re-exporting them;
  repoint `run-manager.ts:5-14`. Move `runProvenanceFromState` to the
  `engine/provenance-shared.ts` leaf (F-03) and repoint
  `run-manifest.ts:11`. Extract `PHASES` and the pure score-shape helpers into
  engine leaves with owner re-exports and repoint `run-store.ts:8-9`. Preserve
  `RunStore` hash verification, persisted JSON shape, and `SCHEMA_VERSION`.
  Keep `[[lat.md/runner-internals#Results and provenance]]` valid via the
  re-exports.

## F-06 — Medium — the cycle gate cannot see dynamic imports

- **Evidence:** `scripts/check-import-cycles.ts:27-80` builds its edge map by
  iterating `source.statements` and only handling `ImportDeclaration` and
  `ExportDeclaration`; `CallExpression` nodes for `import()`/`require()` are
  never visited. The independent AST census found
  `src/farmbench/validity/calibration.ts:163` `await import('../runner/lifecycle-drivers.ts')`
  as a real value edge that the gate does not record. The census still found
  0 SCCs after adding that edge, so no cycle is active.
- **Effect:** a runtime cycle introduced via dynamic import would pass
  `bun run cycles` while still observing partially initialized ESM bindings.
- **Fix:** in `scripts/check-import-cycles.ts`, recurse into each source file's
  AST and add an edge for any `CallExpression` whose expression is the `import`
  keyword or an identifier `require` with a string-literal first argument,
  resolving it with the same `ts.resolveModuleName` call at `:71-76`. Keep the
  type-only exclusions at `:37-62` unchanged. Add a regression test that
  introduces a two-file dynamic cycle in a fixture and asserts the gate fails.

## F-07 — Low — partial coverage in the remaining gates

- **Evidence:** `scripts/check-architecture.ts:34` omits `season`, `validity`,
  and `cli` (F-01). `scripts/check-orphan-modules.ts:29` walks only
  `src/farmbench/engine` and `:42` skips `state/` and `/index.ts`, so unwired
  modules in tools/runner/providers/season are not reported.
  `tests/unit/architecture.test.ts:4-10` explicitly says it "mirrors"
  `check-architecture.ts`, duplicating its narrow regex.
- **Effect:** the integrity story depends on three overlapping but incomplete
  views, and drift between script and unit test would not be detected.
- **Fix:** have the unit test import the shared rule helper from the script
  (or a shared module) instead of copying the regex. Extend the orphan walk to
  all layers while retaining the `state/`, `/index.ts`, and
  `@intentional-dead|unwired` exemptions (`check-orphan-modules.ts:42,45`).
  Update `lat.md/scripts-and-tooling.md` and `lat.md/testing.md` to match.

## F-08 — Info (verified working, no fix required)

- Engine→outer edge count is **0** across value, type-only, and dynamic edges;
  `bun run arch` reports `281 engine file(s)`, `bun run cycles` reports
  `No runtime import cycles found`, `bun run orphans` reports
  `281 engine files`, and `tests/unit/architecture.test.ts` passes.
- Independent SCC pass (including dynamic imports) found **0** multi-module
  components across 574 files.
- The five sanctioned leaves from `lat.md/design-decisions.md#Cycle-free module
  graph` are present and wired: `engine/lease-shared.ts` (fan-in 2),
  `engine/livestock-constants.ts` (3), `engine/labour-ramp.ts` (2),
  `engine/compliance-constants.ts` (2), `tools/registry/info-common.ts` (2).
- The context-injection pattern is live: `engine/livestock-tick.ts:119`
  `LivestockHerdTickContext`, `:145` `updateLivestock`, called at `:997`; no
  reverse import of `engine/livestock.ts` from the tick module.
- Golden suite passes (5/5), and no live model provider was used; the fixed-seed
  probe reference is `--seed 1`.

## F-09 — Blocker (environment) — validation could not be fully closed

- **Evidence:** `bun run check` first failed in `file-size` with
  `fatal: detected dubious ownership in repository at '/workspace/farmer-bench'`
  (`scripts/check-file-length.ts:21` runs `git ls-files`). With a per-command
  `GIT_CONFIG_*` safe.directory override (no config edit), all structural stages
  passed and `bun test` began; it reported one unrelated failure
  (`tests/unit/agent-readiness-v2-crossfile.test.ts:56`,
  expected `manage_bees`, received `send_to_processing`) and the command was
  terminated by the 10-minute wall-clock limit. The `lat_check` tool returned
  only `Check failed` on three attempts, `lat_locate` found no sections for
  existing headings, and no `lat` CLI exists on `PATH` or in `node_modules/.bin`.
- **Effect:** `lat check` and the complete `bun test` stage are unverified for
  this audit; no conclusion about them should be drawn from this document.
- **Fix (operator/environment):** grant the repository a trusted git ownership
  entry in the CI image, allocate a longer timeout for `bun test`, and restore
  a working `lat` CLI/key so `lat check` can be re-run. Then re-run
  [step-6](step-6-validation.md) checks before implementing F-01…F-07.

## Recommended fix order

1. **F-02, F-04** — pure leaf extractions (`core/run-vocabulary.ts`,
   `core/cli-args.ts`) with owner re-exports; lowest risk, no API shape change.
2. **F-03, F-05** — relocate provenance/manifest/record/phase reads into engine
   and persistence leaves; thread `dataDir` through the tool-registration
   context instead of calling `loadSettings()` from a tool.
3. **F-01, F-06, F-07** — tighten the gates only after the code is clean, so
   the stronger gates start green; de-duplicate the unit-test rule.
4. **F-09** — restore the validation environment and re-run the full gate
   suite plus `lat check`; F-08 requires no work.
