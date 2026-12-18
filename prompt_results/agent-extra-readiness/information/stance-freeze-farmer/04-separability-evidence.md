# Stage 4 — Separability evidence

**Question:** does `src/farmbench/runner/conduct.ts#buildStanceSeparabilityReport` produce a measured separability verdict, not a prose claim?

## What works (source-verified)

- `src/farmbench/runner/conduct.ts#StanceSeparabilityReport` (439–447) is a typed report: `schemaVersion`, `samples`, `distinctSignatures`, `separabilityPct`, `separable`, `featureSpread`, `duplicateGroups`.
- `#buildStanceSeparabilityReport` (508–539) is a real measurement, not prose: it throws on fewer than two samples (511–513), computes `featureSpread` over 18 `#CONDUCT_FEATURES` (452–501), groups samples by the JSON of their feature vector (519–523), computes `separabilityPct = round(distinctSignatures / samples * 100)` (525–527), and sets `separable = separabilityPct >= SEPARABILITY_THRESHOLD_PCT` (533; threshold `50` at line 450). `duplicateGroups` names the stances that share a signature (535–537).
- `src/farmbench/public/ops-runner.ts:3–17` re-exports the report type, builder, `PERSONA_FALSIFICATION_REPORT` and `SEPARABILITY_THRESHOLD_PCT`, so an external verifier can import them.

## What is broken / missing for an AI agent

- **F2 (High): no production caller.** Grep for `buildStanceSeparabilityReport` in this checkout finds only: its definition (conduct.ts:508), the re-export (ops-runner.ts:11), the `api-manifest.json` name pin (356), and `tests/unit/engine/conduct-probes.test.ts:99`. `src/farmbench/validity/evidence.ts#collectAutomatedValidityEvidence` (458–506) auto-fills V6/V7/V9/V13 evidence but **never** fills `stanceSeparability`; `buildValidityEvidence` (158–160) attaches it only when a caller supplies it. No season/CLI/gate computes a report for a real run.
- **F3 (High): the threshold cannot fail a publication.** `src/farmbench/validity/gates.ts#evaluateFairness` (713–835) sets `stanceSeparable = stanceSeparability === undefined || stanceSeparability.separable === true` (782–783) and includes it in `pass` (827). `ValidityEvidence.stanceSeparability` is optional (gates.ts:282, evidence.ts:101) and is not one of the mandatory gate ids (`evidence.ts#presentGateIds`/`missingMandatoryGateIds`, 405–425). Absence is reported as the string `not supplied` (785–787) yet passes — precisely the "metric cannot change a decision" defect the prompt targets.
- **F4 (Medium): the only measured verdict is a failing one.** `tests/unit/engine/conduct-probes.test.ts:105–107` asserts `separability.samples === PERSONA_IDS.length` (10), `separability.separable === false`, and `distinctSignatures >= 4`. With 10 samples, `separable === false` implies `separabilityPct < 50`, hence exactly 4 distinct signatures (40%). This is a committed test assertion (historical lead), not a fresh probe; it shows the shipped persona matrix does not clear its own 50% threshold. If the report were wired into V1 today, a real run would fail.
- **F7 (Low): `PERSONA_FALSIFICATION_REPORT` (conduct.ts:562–605) has no caller.** It consumes a separability report and persona signatures to publish `falsifiable`, but grep finds only its definition, the ops-runner re-export (14) and the manifest pin (154). Dead helper.

## Fix

1. Create a production collector that runs a stance-varying, fixed-seed persona sweep and calls `buildStanceSeparabilityReport` on the resulting `ConductSample[]`; attach it to `ValidityEvidence.stanceSeparability` in `collectAutomatedValidityEvidence`.
2. In `evaluateFairness`, require the report for any stance-labelled season: `stanceSeparability !== undefined && stanceSeparability.separable === true`, and publish `separabilityPct` in the gate evidence (not only a boolean verdict).
3. Add a mandatory gate id (or dedicated V-gate) so an omitted report fails closed, consistent with `lat.md/design-decisions.md#Evidence over claims`.
4. Either recalibrate the persona matrix / threshold so `separable` can be true, or stop describing the report as a fairness pass signal; wire `PERSONA_FALSIFICATION_REPORT` into the same collector or remove it from the public surface.

*Evidence: source-verified plus one committed test assertion (labeled committed-artifact). No runtime probe was run.*
