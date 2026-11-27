# Stage 8 — Evidence and settlement

Does a fixed-seed 365-day year produce observable evidence that registers gate constants, or are they advisory?

**What works [S/R].** Coverage is measurable and complete today: 95 source rows, 89 required ids, 100% coverage, provisional coverage assertion passing (runtime probes). `buildCatalogRelease` (`scripts/calibration-report.ts:1065-1161`) assembles blockers, coverage, provisional gaps and provenance summary into a JSON report, and `--evidence-out` can feed V8 metrics into `collectAutomatedValidityEvidence` (`src/farmbench/validity/evidence.ts:196-230` parser).

**What is broken [S/R].** The evidence never reaches a publish decision in the shipped paths: `calibration:report` is not wired into `check` or `RELEASE_COMMANDS` (stage 4), V8 is missing in `--self-check`/`--collect` (probe), and the catalog hash omits tags (stage 5). `src/farmbench/engine/observe.ts#buildObservation` exposes no register state, so an agent cannot observe whether a constant it used is tagged. Registers are therefore advisory in production: healthy data, no enforcement.

**Fix.** Add `calibration:report --evidence-out v8.json` to `check` and release, validate coverage inside `buildCatalogBundle`, include tags in `hashCatalogBundle`, and surface a `provenance` block in observation.
