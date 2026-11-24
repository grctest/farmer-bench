# Validity evidence

Baselines, capability probes, disclosure checks, archive comparisons, errata, and retention prove release readiness.

Evidence is collected and pinned, not asserted in prose: a publish decision cites concrete artifacts. See [[validity#Publication gates]] for how evidence feeds V1–V9.

## Baselines

Operator and heuristic baselines establish that the benchmark is beatable but not trivial.

[[src/farmbench/validity/baselines.ts#runOperatorBaselines]] runs baseline operators and [[src/farmbench/validity/baselines.ts#heuristicBeatsBaseline]] checks beatability. [[src/farmbench/validity/baselines.ts#compareBaselines]] compares runs, and [[src/farmbench/validity/baselines.ts#evaluateBaselineReleaseGate]] blocks release on regression. Supplied evidence is parsed by [[src/farmbench/validity/baselines.ts#parseBaselineGateInput]] and independently recomputed by [[src/farmbench/validity/baselines.ts#evaluateRecomputedBaselineReleaseGate]] before it can pass. `docs/reference/scripted-year-baseline.json` records the deterministic 365-day scripted result for three fixed seeds; it is reproducibility evidence, and seeds 2–3 clear the published floor while seed 1 is unprofitable (−478,835 / +945,707 / +1,469,650 cents profit). `scripts/check-reference-year.ts` verifies the committed opening/terminal NAVs, profit cents, harvested-lot counts and hashes against a fresh dispatcher run; [[scripts/check-reference-year.ts#PUBLISHED_PROFITABILITY_FLOOR_CENTS]] (1 cent) makes a published `profitable: true` flag fail closed if recomputed profit is below the floor, and also fails closed if a recomputed profit at or above the floor is published as unprofitable. The script now dries and delivers its grain so crop lots actually settle. Machinery resale and repair quotes now scale from a stable full-condition basis, which removes the low-condition repair NAV compounding that had made one seed look profitable; the regenerated reference is profitable on seeds 2–3 and unprofitable on seed 1 after correctness fixes to fuel pricing, wear, qualification gates and spatial settlement. Harvest yield is computed from the season quality index and capped nutrient export, but realized yields and fixed household/rent costs still need external calibration before a *higher, calibrated* profitability floor can be justified.

## Capabilities and disclosure

Capability probes prove denied operations stay denied and secrets never leak.

[[src/farmbench/validity/capabilities.ts#capabilityMatrix]] enumerates probes and [[src/farmbench/validity/capabilities.ts#assertCapabilitiesDenied]] enforces outcomes. [[src/farmbench/validity/capabilities.ts#secretExposureScan]] scans prompts and telemetry, while [[src/farmbench/validity/disclosure.ts#assertSeedDisclosure]] and [[src/farmbench/validity/disclosure.ts#assertFairnessSettings]] enforce fairness reporting. [[src/farmbench/validity/capabilities.ts#capabilityEnforcementReport]] is the V9 evidence record, [[src/farmbench/validity/capabilities.ts#measureToolBoundary]] compares declared against exposed tools, and [[src/farmbench/validity/disclosure.ts#buildSeedDisclosure]] plus [[src/farmbench/validity/disclosure.ts#promptParityGate]] build and check seed commitments and prompt parity. [[src/farmbench/validity/capabilities.ts#aggregatePreflightChecks]] folds adapter preflight results into the capability report.

## Archive and drift comparison

Archives are compared across adapters and replays to detect silent drift.

[[src/farmbench/validity/bundles.ts#compareRunArchives]] diffs archive trees and [[src/farmbench/validity/bundles.ts#detectAdapterDrift]] flags adapter divergence. [[src/farmbench/validity/competitors.ts#relativeNavEvidence]] records relative NAV evidence.

## Errata and retention

Errata records corrections; retention policy keeps replacement-only evidence bounded.

[[src/farmbench/validity/errata.ts#ERRATA_REGISTER]] lists corrections and [[src/farmbench/validity/errata.ts#assertErrataRegister]] validates them. [[src/farmbench/validity/errata.ts#recomputeReportingErratum]] recomputes affected reporting, and [[src/farmbench/validity/retention.ts#assertReplacementOnlyForHarnessError]] enforces replacement rules. [[src/farmbench/validity/errata.ts#ERRATA_VERSION_POLICY]] defines correction kinds and the no-overwrite rule with [[src/farmbench/validity/errata.ts#requiresRerunForRuleChange]], and [[src/farmbench/validity/retention.ts#indexRetainedEvidence]] plus [[src/farmbench/validity/retention.ts#discoverRetainedEvidence]] fingerprint evidence and discover it without trusting paths. Records are created and queried by [[src/farmbench/validity/errata.ts#createErrataRecord]] and [[src/farmbench/validity/errata.ts#errataAffecting]], with [[src/farmbench/validity/errata.ts#recoverPlantedReportingBug]] checking recovery.

## Coverage and methodology

Calibration coverage, late bands, and methodology checks close gaps between claims and tests.

[[src/farmbench/validity/calibration-coverage.ts#summarizeCalibrationSourceCoverage]] reports coverage and [[src/farmbench/validity/calibration-bands-late.ts#LATE_CALIBRATION_BANDS]] pins late-season bands. [[src/farmbench/validity/methodology.ts#METHODOLOGY_CHECKS]] lists checks, with [[src/farmbench/validity/methodology.ts#runMethodologyChecks]] executing them and [[src/farmbench/validity/methodology.ts#reconcilePersistedRunEvidence]] reconciling claims against persisted run data. The metamorphic relations are enumerated by [[src/farmbench/validity/metamorphic.ts#runMetamorphicSuite]] with coverage from [[src/farmbench/validity/metamorphic.ts#metamorphicCoverage]].

## Engine exploit evidence

Engine-level exploit probes verify that policy invariants hold under adversarial state.

[[src/farmbench/validity/engine-exploits.ts#collectEngineExploitEvidence]] runs probes and returns [[src/farmbench/validity/engine-exploits.ts#EngineExploitEvidence]]. Evidence is consumed by the exploit gate rather than recomputed per report.

## Automated evidence assembly

Evidence is assembled from existing artifacts and marked complete only when every section is present.

[[src/farmbench/validity/evidence.ts#buildValidityEvidence]] assembles the bundle and [[src/farmbench/validity/evidence.ts#validityEvidenceComplete]] checks completeness. [[src/farmbench/validity/evidence.ts#collectAutomatedValidityEvidence]] gathers automated inputs, and [[src/farmbench/validity/evidence.ts#collectArchiveEvidence]] adds archive proofs. [[src/farmbench/validity/evidence.ts#missingEvidenceSections]] reports gaps, and [[src/farmbench/validity/evidence.ts#parseCalibrationEvidence]] parses calibration artifacts, while [[src/farmbench/validity/counterfactual.ts#labelCounterfactualExperiment]] and [[src/farmbench/validity/counterfactual.ts#assertArchiveUnchanged]] keep counterfactual replays labeled and archives immutable.
