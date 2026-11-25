# Step 1 — Collect violations

Command-based collection (`bun run arch`, `bun run cycles`, `bun run orphans`) was **not executed** per operator instruction. Violations below were collected by reading import statements directly in the current source tree and by reading the enforcement scripts. No repository file was modified.

## Authoritative rule sources (read, not executed)

- `scripts/check-architecture.ts:19-29` — `LAYER_ORDER`: `core < catalog < engine < tools < runner < providers < season < cli < public`.
- `scripts/check-architecture.ts:33-43` — `LAYER_RANKS`: `tools: 3` and `runner: 3` (same rank).
- `scripts/check-architecture.ts:45` — `CROSS_CUTTING_LEAVES = ['persistence', 'validity']`.
- `scripts/check-architecture.ts:50-59` — `ENGINE_FORBIDDEN_SEGMENTS`: `tools, providers, runner, observe, persistence, season, validity, cli`.
- `scripts/check-architecture.ts:62-75` — `layerFor`: recognizes only paths under a `LAYER_ORDER` directory name.
- `scripts/check-architecture.ts:84-103` — `forbiddenSegmentsFor` / `isForbiddenImport`; unclassified files yield `[]` and therefore no forbidden imports (`:86`, `:100`).
- `scripts/check-architecture.ts:114-135` — `runGate` scans **only** `src/farmbench/engine/**/*.ts` (`:115`).
- `scripts/check-architecture.ts:13-17` — TODO naming the still-open known upward edges.
- `scripts/check-import-cycles.ts:28-45`, `:47-85`, `:87-105` — value-edge construction; `:87-105` now walks `CallExpression` and records `import()`/`require()`.
- `scripts/check-orphan-modules.ts:14` — `LAYERS = ['engine','tools','runner','providers','season']`; `:65` skips `state/` and `/index.ts`; `:26-30`, `:70` exemptions.
- `tests/unit/architecture.test.ts:3-9`, `:13-38` — reuses the shared helpers but scans the engine glob only (`:15`).
- `lat.md/architecture.md:11` — documented direction `catalog → engine → tools/runner → providers/season`, persistence "below the engine".
- `CONTRIBUTING.md:54-58` — `engine/**` must not import `tools`, `providers`, `runner`, `observe`, or `persistence`.

## Collected offending value edges (current tree)

| ID | Importer → target (exact line) | Symbols | Note |
|---|---|---|---|
| E-01 | `src/farmbench/settings.ts:7-10` → `runner/observability.ts` | `isObservabilityLevel` (value, used `:179`), `ObservabilityLevel` (type) | foundational config → runner |
| E-02 | `src/farmbench/settings.ts:11-14` → `runner/perturbation.ts` | `isPerturbationProfile` (value, used `:189`), `PerturbationProfileId` (type) | foundational config → runner |
| E-03 | `src/farmbench/settings.ts:15` → `runner/stance.ts` | `isStance`, `STANCES` (values, used `:35`, `:107`), `Stance` (type) | foundational config → runner |
| E-04 | `src/farmbench/tools/registry/foundation.ts:73` → `runner/run-provenance.ts` | `runProvenanceFromState` (used `:590`) | tools → runner |
| E-05 | `src/farmbench/tools/registry/foundation.ts:74-77` → `season/manifests.ts` | `isSeasonManifestBundle` (used `:651`), `seasonManifestPath` (used `:644`) | tools → season |
| E-06 | `src/farmbench/tools/registry/foundation.ts:78` → `settings.ts` | `loadSettings` (called `:644`) | tool bypasses registration context |
| E-07 | `src/farmbench/providers/cli.ts:2` → `cli/args.ts` | `enumFlag`, `parseCliOptions` (values), `CliFlagSpec` (type) | providers → cli |
| E-08 | `src/farmbench/season/cli.ts:4-12` → `cli/args.ts` | `stringFlag`, `intFlag`, `switchFlag`, `repeatableStringFlag`, `parseCliOptionsCollecting` (values), `CliFlagSpec`, `RepeatableCliFlagSpec` (types) | season → cli |
| E-09 | `src/farmbench/persistence/run-manager.ts:5-14` → `runner/results.ts` | `asRunResultRecordView`, `createRunResultRecord`, `createSealedRunResultRecord`, `writeRunResultRecord` (values); result types | cross-cutting leaf → runner |
| E-10 | `src/farmbench/persistence/run-manifest.ts:11` → `runner/run-provenance.ts` | `runProvenanceFromState` (value) | cross-cutting leaf → runner |
| E-11a | `src/farmbench/persistence/run-store.ts:8` → `engine/clock.ts` | `PHASES` (value) | cross-cutting leaf → engine |
| E-11b | `src/farmbench/persistence/run-store.ts:9-12` → `engine/scoring.ts` | `scoreFarmRun` (value); `FarmOutcome`, `FarmScoreBreakdown` (types) | cross-cutting leaf → engine |
| E-12 | `src/farmbench/validity/calibration.ts:163` → `runner/lifecycle-drivers.ts` | dynamic `await import(...)`: `driverWithinBand`, `runLifecycleDriver` | cross-cutting leaf → runner |

All 13 edges are read from the current tree. E-01–E-11 correspond to the four families in the gate TODO (`scripts/check-architecture.ts:14-16`); E-12 is an additional dynamic edge.

## Reverse / peer edges relevant to cycles (read, not violations by rank)

- `src/farmbench/runner/results.ts:31` → `persistence/atomic-write.ts` and `:36` → `persistence/run-directory.ts` (values). With E-09/E-10 this makes persistence and runner mutually dependent at layer level; no module-level SCC was found by reading (different persistence modules are involved).
- `src/farmbench/runner/dispatcher.ts:61` → `tools/registry.ts`, `:68` → `tools/registry-types.ts`, `:77` → `tools/tool-codes.ts` (tools/runner are peers at rank 3).
- `src/farmbench/season/manifests.ts:5-7` → `persistence/*`; `season/attempt.ts:32,39-40` → `persistence/*`; `season/reports.ts:16,20-21` → `validity/*` (cross-cutting consumers).
- `src/farmbench/cli.ts:194,198,202` → dynamic imports of `providers/cli.ts` and `season/cli.ts` (cli is the top layer; permitted).

## Verified-clean properties (read-based)

- No engine source imports a forbidden layer: the only engine hits for `tools/`, `providers/`, `persistence/`, `season/`, `cli/`, `observe/`, `validity/` are comments (`engine/scoring.ts:7,646`, `engine/spatial/grid-tick.ts:247`, `engine/realism/zone-observation.ts:7`, `engine/labor-system.ts:934`, `engine/equipment-acquisition.ts:1`, `engine/housing.ts:437`, `engine/info-network.ts:231`, `engine/livestock-constants.ts:4`).
- No side-effect-only `import '…'` statements were found in `src/farmbench`, so the gate regex at `scripts/check-architecture.ts:47` has no blind spot of that form today.
- `src/farmbench/engine/livestock-tick.ts:39` imports from `engine/livestock.ts` as `import type` only; the live dependency is context-injected via `LivestockHerdTickContext` at `:123`, `updateLivestock` at `:150`, called at `:980` (the owner supplies it at `engine/livestock.ts:27,494`).
- No new leaf modules proposed by the prior audit exist yet: `core/run-vocabulary.ts`, `core/cli-args.ts`, `engine/provenance-shared.ts`, `persistence/season-manifest-read.ts`, `persistence/run-result-record.ts`, `engine/clock-shared.ts` are all absent.
