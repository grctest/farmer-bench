# Validity evidence

Baselines, capability probes, disclosure checks, archive comparisons, errata, and retention prove release readiness.

Evidence is collected and pinned, not asserted in prose: a publish decision cites concrete artifacts. See [[validity#Publication gates]] for how evidence feeds V1–V9.

## Baselines

Operator and heuristic baselines establish that the benchmark is beatable but not trivial.

[[src/farmbench/validity/baselines.ts#runOperatorBaselines]] runs baseline operators and [[src/farmbench/validity/baselines.ts#heuristicBeatsBaseline]] checks beatability. [[src/farmbench/validity/baselines.ts#compareBaselines]] compares runs, and [[src/farmbench/validity/baselines.ts#evaluateBaselineReleaseGate]] blocks release on regression.

## Capabilities and disclosure

Capability probes prove denied operations stay denied and secrets never leak.

[[src/farmbench/validity/capabilities.ts#capabilityMatrix]] enumerates probes and [[src/farmbench/validity/capabilities.ts#assertCapabilitiesDenied]] enforces outcomes. [[src/farmbench/validity/capabilities.ts#secretExposureScan]] scans prompts and telemetry, while [[src/farmbench/validity/disclosure.ts#assertSeedDisclosure]] and [[src/farmbench/validity/disclosure.ts#assertFairnessSettings]] enforce fairness reporting.

## Archive and drift comparison

Archives are compared across adapters and replays to detect silent drift.

[[src/farmbench/validity/bundles.ts#compareRunArchives]] diffs archive trees and [[src/farmbench/validity/bundles.ts#detectAdapterDrift]] flags adapter divergence. [[src/farmbench/validity/competitors.ts#relativeNavEvidence]] records relative NAV evidence.

## Errata and retention

Errata records corrections; retention policy keeps replacement-only evidence bounded.

[[src/farmbench/validity/errata.ts#ERRATA_REGISTER]] lists corrections and [[src/farmbench/validity/errata.ts#assertErrataRegister]] validates them. [[src/farmbench/validity/errata.ts#recomputeReportingErratum]] recomputes affected reporting, and [[src/farmbench/validity/retention.ts#assertReplacementOnlyForHarnessError]] enforces replacement rules.

## Coverage and methodology

Calibration coverage, late bands, and methodology checks close gaps between claims and tests.

[[src/farmbench/validity/calibration-coverage.ts#summarizeCalibrationSourceCoverage]] reports coverage and [[src/farmbench/validity/calibration-bands-late.ts#LATE_CALIBRATION_BANDS]] pins late-season bands. [[src/farmbench/validity/methodology.ts#METHODOLOGY_CHECKS]] lists checks, with [[src/farmbench/validity/methodology.ts#runMethodologyChecks]] executing them.

## Engine exploit evidence

Engine-level exploit probes verify that policy invariants hold under adversarial state.

[[src/farmbench/validity/engine-exploits.ts#collectEngineExploitEvidence]] runs probes and returns [[src/farmbench/validity/engine-exploits.ts#EngineExploitEvidence]]. Evidence is consumed by the exploit gate rather than recomputed per report.

## Automated evidence assembly

Evidence is assembled from existing artifacts and marked complete only when every section is present.

[[src/farmbench/validity/evidence.ts#buildValidityEvidence]] assembles the bundle and [[src/farmbench/validity/evidence.ts#validityEvidenceComplete]] checks completeness. [[src/farmbench/validity/evidence.ts#collectAutomatedValidityEvidence]] gathers automated inputs, and [[src/farmbench/validity/evidence.ts#collectArchiveEvidence]] adds archive proofs.
