# Scripts and tooling

Repository scripts enforce architecture, size, catalog, validity, security, release, and documentation invariants.

These checks run locally and inside the aggregate `check` script, so regressions fail before review. See [[testing#Architecture and size gates]] for the test-facing view.

They divide into [[scripts-and-tooling#Verification scripts]] (dependency direction, file/function size, orphan modules, new-system registration, secret exposure), [[scripts-and-tooling#Static type and module gates]] (import cycles, floating promises, unused exports, reference-year drift), [[scripts-and-tooling#Catalog and methodology]], [[scripts-and-tooling#Calibration and release]], and [[scripts-and-tooling#Bench and docs]]. Most are pure gates that exit nonzero on violation; the calibration, API-manifest, and docs scripts also emit committed evidence artifacts that downstream gates verify.

## Verification scripts

Architecture, size, orphan, new-system, and security scripts encode structural rules.

[[scripts/check-architecture.ts]] enforces dependency direction, and [[scripts/check-file-length.ts]] plus [[scripts/check-function-length.ts]] bound size. [[scripts/check-orphan-modules.ts]] catches unwired modules, [[scripts/check-new-system.ts]] validates new system registration, and [[scripts/check-security.ts]] scans for secret exposure.

`LAYER_ORDER` ranks core < catalog < engine < tools/runner < providers/season < cli/public, with `persistence` and `validity` as cross-cutting leaf-only consumers. Today the gate enforces only the `engine` hop, via `ENGINE_FORBIDDEN_SEGMENTS` (tools, providers, runner, observe, persistence, season, validity, cli); `forbiddenSegmentsFor` already computes the full table-derived rule for other layers but is exposed for callers/tests rather than enforced. The check also rejects committed backup artifacts (`*.new`, `*.bak`, `*.orig`, `*.save`, `*.tmp`, `-tmp`, `~`) across `src/`, `tests/` and `scripts/`, except one known stale copy. File length is a ratchet: `MAX_LINES` is 1500 and `file-size-baseline.json` records accepted oversized paths (skipping `lat.md/` and audit-output prefixes), so shrinking debt is always accepted while a new or grown oversize file fails. Function length uses `MAX_FUNCTION_LINES` = 800 with no exception ratchet. `check-new-system` audits every `create*System` factory in `systems.ts` for a module, a top docstring, and test/source references as errors; invariants, metamorphic, and telemetry mentions are warnings only. `auditSecurity` scans `src`, `scripts`, `tests`, and `docs` for six secret patterns, checks lockfile v1 and sha512 integrity, flags floating dependency ranges, and proves logger redaction.

## Static type and module gates

Three compiler-backed scripts extend the aggregate `check` beyond lint and `tsc`.

[[scripts/check-import-cycles.ts]] rejects runtime import cycles while allowing type-only edges. [[scripts/check-floating-promises.ts]] uses the repository TypeScript program to reject promise-valued expression statements (the compiler-resolved type avoids the `fc.assert` false positives of Biome's nursery rule). [[scripts/check-unused-exports.ts]] is a ratchet against unreferenced exported values, with the accepted baseline in [[scripts/unused-exports-baseline.json]]; `bun run unused-exports --update` commits a smaller baseline after dead code is removed. [[scripts/check-reference-year.ts]] recomputes the scripted 365-day reference against [[docs/reference/scripted-year-baseline.json]] and fails on hash, outcome or profitability drift; `bun run reference:year` regenerates the artifact after a reviewed physics change. `biome.json` promotes `noUselessElse`, `noUnusedTemplateLiteral`, `noParameterAssign`, and `useNumberToFixedDigitsArgument` to errors, keeps `noConsole`/`noShadow` as warnings, and pins formatter defaults so Biome upgrades cannot silently reformat the tree.

## Catalog and methodology

Catalog lint, methodology checks, validity gates, and the realities matrix keep data and claims consistent.

[[scripts/catalog_lint.ts]] validates catalog cross-references, and [[scripts/methodology-check.ts]] verifies documented methodology. [[scripts/validity-gates.ts]] evaluates publication gates, while [[scripts/realities_matrix.ts#renderRealitiesMatrix]] renders the realism support matrix.

`catalog_lint.ts` loads the bundle, computes `cropEconomicIndicators` and `provenanceGaps` per crop, and prints gross/seed/N margins, break-even yield, seed share, machine h/ha, price basis, and estimate/low provenance tags. Its margins subtract seed and nitrogen only — machinery, crop protection, and labour stay outside this provisional table, so it is a report rather than a gate. `methodology-check.ts` runs `runMethodologyChecks` and exits nonzero on a failing formula; each result prints PASS/FAIL with a JSON summary. The validity-gates CLI fails closed on any missing evidence section: `--self-check` runs deterministic metamorphic, exploit, capability, and performance harnesses without model calls; `--nightly` runs randomized invariant examples and driver samples; `--collect` merges static and engine-executed exploit probes with archive and calibration evidence. `renderRealitiesMatrix` joins the Plan 19 register to an evidence JSON keyed by ID, requiring eight non-blank cells (`state`, `mechanic`, `observationTool`, `costTime`, `event`, `outcomeMetric`, `test`, `calibration`) per mapped row and marking unmapped rows `Not mapped`; `--check` only verifies the generated artifact is current. See [[validity#Publication gates]].

## Calibration and release

Calibration reports, release workflow, and API manifest keep published artifacts current.

[[scripts/calibration-report.ts#runCalibrationReport]] builds calibration evidence, and [[scripts/release.ts#runReleaseWorkflow]] runs release steps. [[scripts/generate-api-manifest.ts]] regenerates the API manifest, and [[scripts/check-golden-updates.ts]] enforces golden update trailers.

`runCalibrationReport` prints a fail-closed JSON report combining catalog/provenance claims, source-register coverage, provisional tags, and calibration-band acceptance; `--evidence-out` writes V8 metrics for the validity collector and `--report-only` suppresses the nonzero exit. `buildCalibrationRelease` collects blockers from rejected deviations, missing source constants, band/exclusion mismatches, untagged provisionals, and the acceptance gate. `runReleaseWorkflow` runs `RELEASE_COMMANDS` in a fixed order — release-metadata, security, types, lint, helper-caller, architecture, catalog, calibration V8 export, `validity:gates --collect` over operator-supplied external evidence with `--baseline committed`, a `farmbench publish --evidence` publication gate, the `--nightly --require-minimums` gate, reference-year drift, golden tests, CLI help, then a smoke run — stopping at the first nonzero step and writing `dist/release.json` only when the collected validity evidence is publishable, with version, git revision, lockfile SHA-256, and the collected validity, baseline, and nightly gate results as a dry run that publishes nothing. `generate-api-manifest.ts` fingerprints the sorted runtime exports of [[src/farmbench/index.ts]] with `canonicalHash` at `schemaVersion: 1`; `--check` fails on drift while `api:manifest` writes the artifact. `validateGoldenUpdate` requires any `tests/golden/` change to carry a `Golden-Update: true` commit trailer, a `CHANGELOG.md` edit, and an Unreleased bullet naming comparability impact.

[[scripts/check-api-barrels.ts]] is a read-only entry-point gate: it fails when [[src/farmbench/public-engine.ts]] and [[src/farmbench/public/engine.ts]] expose different runtime export sets, or when [[src/farmbench/ops-surface.ts]] exports a name absent from [[src/farmbench/index.ts]]. It runs as `bun run api:barrels` in the aggregate `check` chain; manifest generation stays a separate `bun run api:manifest` step.

## Bench and docs

Bench harnesses and docs tooling support measured performance and generated documentation.

[[scripts/bench]] holds tick and parallel benchmarks, which back the budgets in [[validity#Calibration and performance]]. [[scripts/docs_tools.ts]] builds API docs and [[scripts/generate_noop_golden.ts]] regenerates golden no-op fixtures.

`scripts/bench` is a directory of harnesses: `tick-bench.ts`, `parallel-bench.ts`, `parallel-workers.ts`, `check-budgets.ts`, and `year-proof.ts`. `docs_tools.ts` derives one schema per registered tool from `exportToolSchemas`, synthesizes stub schemas for provider-gated placeholders so docs cover every registered tool exactly once, chunks each domain into files of at most `MAX_JSON_LINES` = 1000 to stay under the repo file-size cap, deletes stale shards, and writes a `docs/reference/tools.json` manifest with the tool count and per-tool location. `generate_noop_golden.ts` advances a fixed `farmbench-noop-golden-v1` run for 1460 ticks, shards the resulting state hashes at 365 per file, and writes `tests/golden/noop-run.json` with catalog and initial hashes for regression comparison; any physics change must be reviewed and the fixture regenerated.
