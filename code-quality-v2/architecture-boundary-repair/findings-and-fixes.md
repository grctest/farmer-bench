# Findings and fixes — architecture boundary repair (v2)

Severity-ranked, source-verified findings from a **read-only** audit. Every finding was checked against the current tree with Read/Grep/Glob and `lat_*` tools; **no repository file was changed**. "Fix" is a text-only proposal for a later, explicitly authorized implementation pass. Evidence is exact current-tree `file:line` citations; no command output is claimed.

## Summary table (in scope)

| ID | Severity | Finding | Evidence anchor |
|---|---|---|---|
| C-01 | **Critical** | Gate rule model cannot classify persistence, validity, or root files, so the documented direction can never be enforced for most open edges | `scripts/check-architecture.ts:19-29,62-75,84-103` |
| H-01 | **High** | Foundational `settings.ts` imports three runner value modules | `settings.ts:7-15,35,107,179,189` |
| H-02 | **High** | Gate still enforces only `engine/**`; full layer table exists but is unused | `scripts/check-architecture.ts:13-17,114-135`; `tests/unit/architecture.test.ts:15` |
| H-03 | **High** | `tools/registry/foundation.ts` reaches runner, season, and settings | `foundation.ts:73-78,590,644,651` |
| M-01 | **Medium-High** | providers and season value-import the CLI arg parser | `providers/cli.ts:2`; `season/cli.ts:4-12` |
| M-02 | **Medium** | persistence value-imports runner/engine implementations | `run-manager.ts:5-14`; `run-manifest.ts:11`; `run-store.ts:8-12`; `runner/results.ts:31,36` |
| M-03 | **Medium** | `tools` and `runner` share rank 3, so `tools → runner` is not "upward" under the table | `scripts/check-architecture.ts:37-38` |
| L-01 | **Low** | Committed stale backup under `engine/` is allowlisted from the gate | `scripts/check-architecture.ts:118-124`; `engine/agronomy.ts.new:1-40` |
| I-01 | **Info** | Sanctioned leaves, context seam, engine cleanliness, and widened cycle/orphan gates verified working | `lat.md/design-decisions.md:59`; `engine/livestock-tick.ts:123,150,980`; `check-import-cycles.ts:87-105`; `check-orphan-modules.ts:14` |
| I-02 | **Info** | Duplicate `ObservabilityLevel` unions need a deliberate choice during any leaf extraction | `runner/observability.ts:19`; `engine/state/advanced-systems-state.ts:5` |

Out-of-scope blockers/environmental limits are listed separately at the end.

---

## C-01 — Critical — the gate's rule model cannot see most of the offending files

**Finding.** `LAYER_ORDER` (`scripts/check-architecture.ts:19-29`) contains only `core, catalog, engine, tools, runner, providers, season, cli, public`. `CROSS_CUTTING_LEAVES` (`:45`) lists `persistence` and `validity` separately, but `layerFor` (`:62-75`) iterates **only** `LAYER_ORDER`, so every path under `persistence/` or `validity/` — and every root-level module (`settings.ts`, `cli.ts`, `logging.ts`, `ops-surface.ts`, `index.ts`, `public-engine.ts`, `version.ts`) — returns `undefined` (`:74`). `forbiddenSegmentsFor` then returns `[]` (`:86`) and `isForbiddenImport` returns `false` (`:99-100`).

**Impact.** The previously proposed fix "generalize the gate to the full table and scan every file" (prior report F-01; `scripts/check-architecture.ts:13-17` TODO) would still **not** detect E-01-E-03 (`settings.ts`), E-09-E-11 (`persistence/*`), or E-12 (`validity/*`). Only E-05, E-07, E-08 would be caught; E-04 is also invisible because of M-03. The goal "the documented layer order is actually enforced by the code" is therefore unreachable by the previously proposed gate change alone.

**Proposed fix (text).** Extend `layerFor` (`scripts/check-architecture.ts:62-75`) to assign a rank to cross-cutting leaves and root modules — e.g. treat `persistence`/`validity` as explicitly ranked leaves that may not value-import from `engine`/`tools`/`runner`/`season`/`cli`, and classify `settings.ts`/`logging.ts` as foundational (below engine) and `cli.ts`/`public-engine.ts`/`index.ts` as entry points. Concretely, add a `ROOT_LAYER_OVERRIDES: Readonly<Record<string, Layer>>` consulted before the directory loop, and add `persistence`/`validity` to a rank-bearing structure (not only `CROSS_CUTTING_LEAVES`). Then, and only then, generalize `runGate` (H-02). Keep `node:`/`bun:` exemption at `:97-98`.

## H-01 — High — foundational settings imports runner values

**Finding.** `src/farmbench/settings.ts:7-10` imports `isObservabilityLevel` (value) and `ObservabilityLevel` (type) from `runner/observability.ts`; `:11-14` imports `isPerturbationProfile` and `PerturbationProfileId` from `runner/perturbation.ts`; `:15` imports `isStance`, `STANCES`, `Stance` from `runner/stance.ts`. Value uses at `:35` (`STANCES.map`), `:107` (`isStance`), `:179` (`isObservabilityLevel`), `:189` (`isPerturbationProfile`). Settings is consumed by CLI, tools (`foundation.ts:78`), providers (`providers/cli.ts:3`), season (`season/cli.ts:21-26`), and public barrels (`public/ops-config.ts`). No runner module imports `settings.ts` (searched `src/farmbench/runner`: zero matches), so there is no active SCC today.

**Impact.** The foundational config module is one import away from a `settings ↔ runner` runtime cycle; a natural "runner reads settings" change would break ESM initialization while the arch gate (C-01) stays silent.

**Proposed fix (text).** Create leaf `src/farmbench/core/run-vocabulary.ts` with `STANCES`, `Stance`, `isStance` (from `stance.ts:10-22,25,33-35`), `ObservabilityLevel`, `OBSERVABILITY_LEVELS`, `isObservabilityLevel` (`observability.ts:19,22-27,56-60`), `PerturbationProfileId`, `isPerturbationProfile` (`perturbation.ts:12-17,90-94`). Owners re-export the moved names.

Before (`settings.ts:7-15`): three imports from `./runner/observability.ts`, `./runner/perturbation.ts`, `./runner/stance.ts`.
After (proposed): one import from `./core/run-vocabulary.ts` with the same named symbols.

Preserve `RawSettingsSchema` (`:17-42`, especially `:35`), the guards at `:107,179,189`, and `resolveRunSettings` defaults at `:316-318`. Keep `FarmBenchSettings` (`:55-72`) and `ResolvedRunSettings` (`:299-303`) shapes unchanged. Move only the `@lat:`/`lat.md` links described in `step-5-update-documentation.md`. Watch I-02 before consolidating the union types.

## H-02 — High — the architecture gate still enforces only the engine hop

**Finding.** `scripts/check-architecture.ts:114-135` builds `engineFiles = new Bun.Glob('src/farmbench/engine/**/*.ts')` (`:115`) and only checks those files (`:127-135`). The full table and helper (`:19-90`) are defined but unused by `runGate`. `tests/unit/architecture.test.ts:15` scans the same engine-only glob, although it correctly reuses the shared helper (`:3-9`, `:31`). The TODO at `scripts/check-architecture.ts:13-17` explicitly lists the still-unenforced edges `settings → runner`, `tools → runner/season`, `providers/season → cli`, `persistence → runner/engine`.

**Impact.** Three of the four documented hops (`catalog → engine → tools/runner → providers/season`, `lat.md/architecture.md:11`) are unenforced; a new upward edge in tools/runner/providers/season/persistence passes the gate.

**Proposed fix (text).** After H-01/H-03/M-01/M-02 and C-01 are applied, change `engineFiles` to `src/farmbench/**/*.ts` in `runGate` (`:115`) and keep the existing per-specifier `isForbiddenImport` call (`:130-133`). Remove the TODO (`:13-17`). Widen `tests/unit/architecture.test.ts:15` to the same file set. Update `lat.md/scripts-and-tooling.md:11`, `lat.md/testing.md:33-35`, and `CONTRIBUTING.md:54-58` to describe the generalized rule.

## H-03 — High — a tool handler reaches runner, season, and settings

**Finding.** `src/farmbench/tools/registry/foundation.ts:73` imports `runProvenanceFromState` from `runner/run-provenance.ts` (used `:590`); `:74-77` imports `isSeasonManifestBundle`/`seasonManifestPath` from `season/manifests.ts` (used `:651`, `:644`); `:78` imports `loadSettings` from `settings.ts` and calls it at `:644`. `foundationToolEntries` is static (`:859`), wired at `tools/registry.ts:36,189`.

**Impact.** The tool layer depends on the two outermost layers and on the config root; a season manifest layout or provenance change can alter a tool result — exactly the cross-layer corruption the layer order prevents. The `loadSettings()` call also bypasses the tool registration context.

**Proposed fix (text).** Move `runProvenanceFromState` (+ `runProvenanceFromConfig`, `isRunProvenance`, `STATE_PROVENANCE_KEY`, types) to leaf `src/farmbench/engine/provenance-shared.ts`, re-export from `runner/run-provenance.ts`; repoint `foundation.ts:73` and `persistence/run-manifest.ts:11`. Move the pure path builder/shape guard to leaf `src/farmbench/persistence/season-manifest-read.ts`, re-export from `season/manifests.ts`; repoint `foundation.ts:74-77`. Replace `loadSettings().dataDir` at `foundation.ts:644` with a `dataDir` value threaded through the `tools/registry.ts` registration inputs; remove `foundation.ts:78`. Keep tool names, aliases, and `foundationToolEntries` order (`:859`) unchanged.

## M-01 — Medium-High — providers and season import the CLI arg parser upward

**Finding.** `src/farmbench/providers/cli.ts:2` imports `CliFlagSpec` (type), `enumFlag`, `parseCliOptions` (values) from `../cli/args.ts`. `src/farmbench/season/cli.ts:4-12` imports `CliFlagSpec`, `intFlag`, `parseCliOptionsCollecting`, `RepeatableCliFlagSpec`, `repeatableStringFlag`, `stringFlag`, `switchFlag` from the same file. `lat.md/cli-and-operations.md:11` documents the parser as a CLI concern; `cli/args.ts:1-9` is its owner header and `:27` defines `parseCliOptions`.

**Impact.** providers/season (rank 4) depend on cli (rank 5); the shared flag vocabulary cannot be reused without dragging in the CLI layer.

**Proposed fix (text).** Extract all primitives (`cli/args.ts:11-181`) to leaf `src/farmbench/core/cli-args.ts`; leave `cli/args.ts` as a pure re-export barrel; repoint `providers/cli.ts:2` and `season/cli.ts:12` to `../core/cli-args.ts`. Preserve exact error strings asserted by CLI tests (`cli/args.ts:7-8,23-25`) and the `@lat:` backlink at `:20`.

## M-02 — Medium — persistence value-imports runner/engine implementations

**Finding.** `src/farmbench/persistence/run-manager.ts:5-14` value-imports `asRunResultRecordView`, `createRunResultRecord`, `createSealedRunResultRecord`, `writeRunResultRecord` (and four types) from `runner/results.ts`; `:4` and `:15` type-import `ConductProfile`/`StewardshipReport`. `persistence/run-manifest.ts:11` value-imports `runProvenanceFromState` from `runner/run-provenance.ts` (`:10` is type-only). `persistence/run-store.ts:8` value-imports `PHASES` from `engine/clock.ts`; `:9-12` value-imports `scoreFarmRun` and types from `engine/scoring.ts`. The reverse exists at `runner/results.ts:31,36` (value imports of persistence modules), making a layer-level two-way dependency (no module-level SCC found by reading).

**Impact.** Record construction, provenance reading, and phase/score shape are owned by higher layers, so persistence cannot evolve independently; a future direct back-import would be a real cycle. The literal `observe` import the rule targets is absent, which is verified working.

**Proposed fix (text).** Extract the run-result record primitives to leaf `persistence/run-result-record.ts` with `runner/results.ts` re-exporting; repoint `run-manager.ts:5-14`. Extract `PHASES`/`Phase` to engine leaf `engine/clock-shared.ts` with owner re-export; repoint `run-store.ts:8`. Extract only the score-shape helper needed by persistence to an engine leaf; keep `scoreFarmRun`/`SCORING_POLICY_HASH` in `engine/scoring.ts`; repoint `run-store.ts:9-12`. Preserve `RunStore` hash verification, persisted JSON shape, and `SCHEMA_VERSION`.

## M-03 — Medium — tools/runner share a rank, hiding E-04

**Finding.** `scripts/check-architecture.ts:37-38` assigns `tools: 3` and `runner: 3`. `forbiddenSegmentsFor` (`:84-90`) filters only ranks **greater** than the importer's, so a generalized gate would still never flag `tools/registry/foundation.ts:73 → runner/run-provenance.ts`. The same TODO (`:14-15`) calls `tools → runner` an upward edge, so the table and its own TODO disagree.

**Proposed fix (text).** Either add an explicit `tools → runner` prohibition in `forbiddenSegmentsFor` for tools sources (dedicated set), or amend the documented layer order to make `tools` strictly below `runner` and update `LAYER_RANKS` accordingly. Choose one explicitly; do not leave the ambiguity. E-04 is removed by H-03's provenance leaf either way.

## L-01 — Low — allowlisted stale backup under engine/

**Finding.** `check-architecture.ts:118-124` scans backup artifacts but explicitly allowlists `src/farmbench/engine/agronomy.ts.new` via `KNOWN_STALE_COPIES` (`:119`). That 1266-line file exists (`engine/agronomy.ts.new:1-1266`); its imports are core/engine-only (`:3-40`), so it violates no boundary today, but it is a committed duplicate that the gate deliberately ignores and could drift.

**Proposed fix (text).** Remove the allowlist entry after deleting the obsolete file in a separate, approved cleanup; until then, leave it. No boundary fix depends on this file.

## I-01 — Info — verified working (no fix required)

- No engine source imports `tools`, `providers`, `runner`, `observe`, `persistence`, `season`, `validity`, or `cli`: all hits in `src/farmbench/engine` are comments (`engine/scoring.ts:7,646`; `engine/spatial/grid-tick.ts:247`; `engine/realism/zone-observation.ts:7`; `engine/labor-system.ts:934`; `engine/equipment-acquisition.ts:1`; `engine/housing.ts:437`; `engine/info-network.ts:231`; `engine/livestock-constants.ts:4`).
- No side-effect-only `import '…'` statements were found in `src/farmbench`, so `IMPORT_PATTERN` (`check-architecture.ts:47`) has no blind spot of that form today.
- The sanctioned leaves from `lat.md/design-decisions.md:59` exist: `engine/lease-shared.ts`, `engine/livestock-constants.ts`, `engine/labour-ramp.ts`, `engine/compliance-constants.ts`, `tools/registry/info-common.ts`, `engine/system-seed.ts`.
- `LivestockHerdTickContext` injection is intact: `engine/livestock-tick.ts:123,150,980`; owner supplies it at `engine/livestock.ts:27,494`; the tick's import from `livestock.ts` is type-only (`livestock-tick.ts:39`).
- Drift resolved since the prior audit: the cycle gate now records dynamic imports (`check-import-cycles.ts:87-105`), the orphan gate covers all five layers (`check-orphan-modules.ts:14,60-80`), and the unit test reuses the shared rule helper (`tests/unit/architecture.test.ts:3-9`). No new leaves or source fixes were applied.

## I-02 — Info — duplicate observability union (caution, not a boundary fix)

`ObservabilityLevel` is declared at `runner/observability.ts:19` as `full|noisy|delayed|missing` and at `engine/state/advanced-systems-state.ts:5` as `full|noisy|delayed`; `PerturbationProfileId` is declared at both `engine/state/advanced-systems-state.ts:7-12` and `runner/perturbation.ts:12-17`. A mechanical consolidation into `core/run-vocabulary.ts` (H-01) must choose the canonical union deliberately because public types at `public/engine.ts:159,174` and `public/engine-core.ts:190,193` depend on it. Treat any widening/narrowing as a separate type-contract change (`step-4-preserve-contracts.md`).

---

## Out-of-scope blockers / environmental limits

- **No command-based validation.** Per operator instruction, `bun`, `bun run arch/cycles/orphans/check`, tests, golden, benchmarks, and CLI probes were not run. Therefore no gate/test/`lat check` output is attached as evidence and no claim about current green/red status is made. See `step-6-validation.md`.
- **`lat_*` tooling unavailable.** `lat_locate` (`Module layers`, `Cycle-free module graph`) and `lat_refs` (`architecture`) returned no sections/references in this environment; no Lat-derived evidence is claimed.
- **Prior audit is a cross-check only.** The earlier folder (`code-quality/architecture-boundary-repair/`) was read for context; its line numbers and some gate claims are stale (see `step-2-classify-edges.md`). Nothing here was copied without fresh verification, and `code-quality/` was not written to.
- **Implementation is a separate request.** All fixes above are text-only; no source, test, config, `lat.md/`, README, CONTRIBUTING, generated file, or cache was intentionally modified.

## Recommended implementation order

1. **C-01 + H-01 + M-01** — introduce `core/run-vocabulary.ts` and `core/cli-args.ts`, repoint consumers, keep owner re-exports (lowest risk, no API shape change); extend `layerFor` as part of C-01.
2. **H-03 + M-02** — provenance/manifest/record/phase leaves and `dataDir` injection; remove `foundation.ts:78`.
3. **M-03, H-02** — settle tools/runner rank, then widen the gate and unit test together so stronger gates start green.
4. **L-01, I-02** — cleanup and type-contract audit in their own approved passes.
