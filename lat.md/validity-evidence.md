# Validity evidence

Baselines, capability probes, disclosure checks, archive comparisons, errata, and retention prove release readiness.

Evidence is collected and pinned, not asserted in prose: a publish decision cites concrete artifacts. See [[validity#Publication gates]] for how evidence feeds V1–V9.

## Baselines

Operator and heuristic baselines establish that the benchmark is beatable but not trivial.

[[src/farmbench/validity/baselines.ts#runOperatorBaselines]] runs baseline operators and [[src/farmbench/validity/baselines.ts#heuristicBeatsBaseline]] checks beatability. [[src/farmbench/validity/baselines.ts#compareBaselines]] compares runs, and [[src/farmbench/validity/baselines.ts#evaluateBaselineReleaseGate]] blocks release on regression. Supplied evidence is parsed by [[src/farmbench/validity/baselines.ts#parseBaselineGateInput]] and independently recomputed by [[src/farmbench/validity/baselines.ts#evaluateRecomputedBaselineReleaseGate]] before it can pass. `docs/reference/scripted-year-baseline.json` records the deterministic 365-day scripted result for three fixed seeds; it is reproducibility evidence, and seed 3 clears the published floor while seeds 1–2 are unprofitable (−2,103,118 / −2,968,792 / +431,722 cents profit). `scripts/check-reference-year.ts` verifies the committed opening/terminal NAVs, profit cents, harvested-lot counts and hashes against a fresh dispatcher run; [[scripts/check-reference-year.ts#PUBLISHED_PROFITABILITY_FLOOR_CENTS]] (1 cent) makes a published `profitable: true` flag fail closed if recomputed profit is below the floor, and also fails closed if a recomputed profit at or above the floor is published as unprofitable. The script now dries and delivers its grain so crop lots actually settle. Machinery resale and repair quotes now scale from a stable full-condition basis, which removes the low-condition repair NAV compounding that had made one seed look profitable; the regenerated reference is profitable on seed 3 and unprofitable on seeds 1–2 after correctness fixes to fuel pricing, wear, qualification gates and spatial settlement. Harvest yield is computed from the season quality index and capped nutrient export, but realized yields and fixed household/rent costs still need external calibration before a _higher, calibrated_ profitability floor can be justified. [[src/farmbench/engine/livestock-movements.ts#appendHerdMovement]] omits `purchaseOnFile` when no purchase certificate exists, so canonical hashing never receives an `undefined` field.

## Counterfactual lens harness

All 113 audit lenses have a paired fixed-seed counterfactual published in the reference artifact, with a profitable-seed floor so no lens is graded on a losing seed.

[[src/farmbench/runner/lifecycle-drivers-environmental.ts#COUNTERFACTUAL_LENSES]] declares one declarative spec per lens: two arm labels, the priced seam, the metric, the opening-state transform and optional settlement steps. [[src/farmbench/runner/scenario-library.ts#runLensCounterfactual]] runs both arms through the existing paired lifecycle drivers on one seed, then asserts a strictly positive NAV-or-cash delta and differing terminal hashes. [[src/farmbench/runner/scenario-library.ts#selectLensCounterfactualSeed]] verifies profitability before grading, so losing seeds 1–2 are never selected while seed 3 is profitable. Each published `lensCounterfactuals` entry in [[docs/reference/scripted-year-baseline.json]] records the priced delta and both terminal hashes; `scripts/check-reference-year.ts` recomputes all 113 pairs and fails on any drift or non-positive delta.

The 55 environmental lenses and 58 sales lenses are all wired. Environmental seams include soil N/P/K, crop yield, structure condition, neighbour standing, herd condition, lot grade and power availability; sales seams include state-derived market prices, lot grade and moisture at `sell_spot`, ancillary wages, traceability credit and land market value. A lens whose product-specific settlement seam is advisory-only is represented by the nearest priced proxy, named in its `seam` field, rather than by a private scoring rule; the harness never edits engine rules or scoring. [[src/farmbench/runner/lifecycle-drivers-environmental.ts#cropTransform]] sets the published one-night frost guard on each crop-yield arm so the synthetic stand survives the first-night frost kill gate and its yield difference is actually priced. See [[lat.md/agent-readiness.md#Counterfactual lens coverage]] for the readiness interpretation and [[v6-remediation#Evidence and counterfactual lanes]] for the separate fixed-seed v6 persona lanes.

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
