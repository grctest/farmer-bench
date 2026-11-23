# Scripts and tooling

Repository scripts enforce architecture, size, catalog, validity, security, release, and documentation invariants.

These checks run locally and inside the aggregate `check` script, so regressions fail before review. See [[testing#Architecture and size gates]] for the test-facing view.

## Verification scripts

Architecture, size, orphan, new-system, and security scripts encode structural rules.

[[scripts/check-architecture.ts]] enforces dependency direction, and [[scripts/check-file-length.ts]] plus [[scripts/check-function-length.ts]] bound size. [[scripts/check-orphan-modules.ts]] catches unwired modules, [[scripts/check-new-system.ts]] validates new system registration, and [[scripts/check-security.ts]] scans for secret exposure.

## Static type and module gates

Three compiler-backed scripts extend the aggregate `check` beyond lint and `tsc`.

[[scripts/check-import-cycles.ts]] rejects runtime import cycles while allowing type-only edges. [[scripts/check-floating-promises.ts]] uses the repository TypeScript program to reject promise-valued expression statements (the compiler-resolved type avoids the `fc.assert` false positives of Biome's nursery rule). [[scripts/check-unused-exports.ts]] is a ratchet against unreferenced exported values, with the accepted baseline in [[scripts/unused-exports-baseline.json]]; `bun run unused-exports --update` commits a smaller baseline after dead code is removed. [[scripts/check-reference-year.ts]] recomputes the scripted 365-day reference against [[docs/reference/scripted-year-baseline.json]] and fails on hash, outcome or profitability drift; `bun run reference:year` regenerates the artifact after a reviewed physics change. `biome.json` promotes `noUselessElse`, `noUnusedTemplateLiteral`, `noParameterAssign`, and `useNumberToFixedDigitsArgument` to errors, keeps `noConsole`/`noShadow` as warnings, and pins formatter defaults so Biome upgrades cannot silently reformat the tree.

## Catalog and methodology

Catalog lint, methodology checks, validity gates, and the realities matrix keep data and claims consistent.

[[scripts/catalog_lint.ts]] validates catalog cross-references, and [[scripts/methodology-check.ts]] verifies documented methodology. [[scripts/validity-gates.ts]] evaluates publication gates, while [[scripts/realities_matrix.ts#renderRealitiesMatrix]] renders the realism support matrix.

## Calibration and release

Calibration reports, release workflow, and API manifest keep published artifacts current.

[[scripts/calibration-report.ts#runCalibrationReport]] builds calibration evidence, and [[scripts/release.ts#runReleaseWorkflow]] runs release steps. [[scripts/generate-api-manifest.ts]] regenerates the API manifest, and [[scripts/check-golden-updates.ts]] enforces golden update trailers.

[[scripts/check-api-barrels.ts]] is a read-only entry-point gate: it fails when [[src/farmbench/public-engine.ts]] and [[src/farmbench/public/engine.ts]] expose different runtime export sets, or when [[src/farmbench/ops-surface.ts]] exports a name absent from [[src/farmbench/index.ts]]. It runs as `bun run api:barrels` in the aggregate `check` chain; manifest generation stays a separate `bun run api:manifest` step.

## Bench and docs

Bench harnesses and docs tooling support measured performance and generated documentation.

[[scripts/bench]] holds tick and parallel benchmarks, which back the budgets in [[validity#Calibration and performance]]. [[scripts/docs_tools.ts]] builds API docs and [[scripts/generate_noop_golden.ts]] regenerates golden no-op fixtures.
