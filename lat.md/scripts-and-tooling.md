# Scripts and tooling

Repository scripts enforce architecture, size, catalog, validity, security, release, and documentation invariants.

These checks run locally and inside the aggregate `check` script, so regressions fail before review. See [[testing#Architecture and size gates]] for the test-facing view.

## Verification scripts

Architecture, size, orphan, new-system, and security scripts encode structural rules.

[[scripts/check-architecture.ts]] enforces dependency direction, and [[scripts/check-file-length.ts]] plus [[scripts/check-function-length.ts]] bound size. [[scripts/check-orphan-modules.ts]] catches unwired modules, [[scripts/check-new-system.ts]] validates new system registration, and [[scripts/check-security.ts]] scans for secret exposure.

## Catalog and methodology

Catalog lint, methodology checks, validity gates, and the realities matrix keep data and claims consistent.

[[scripts/catalog_lint.ts]] validates catalog cross-references, and [[scripts/methodology-check.ts]] verifies documented methodology. [[scripts/validity-gates.ts]] evaluates publication gates, while [[scripts/realities_matrix.ts#renderRealitiesMatrix]] renders the realism support matrix.

## Calibration and release

Calibration reports, release workflow, and API manifest keep published artifacts current.

[[scripts/calibration-report.ts#runCalibrationReport]] builds calibration evidence, and [[scripts/release.ts#runReleaseWorkflow]] runs release steps. [[scripts/generate-api-manifest.ts]] regenerates the API manifest, and [[scripts/check-golden-updates.ts]] enforces golden update trailers.

## Bench and docs

Bench harnesses and docs tooling support measured performance and generated documentation.

[[scripts/bench]] holds tick and parallel benchmarks, which back the budgets in [[validity#Calibration and performance]]. [[scripts/docs_tools.ts]] builds API docs and [[scripts/generate_noop_golden.ts]] regenerates golden no-op fixtures.
