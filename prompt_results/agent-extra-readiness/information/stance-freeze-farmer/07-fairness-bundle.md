# Stage 7 — Fairness bundle

**Question:** does the stance label and separability verdict land in published fairness evidence through `src/farmbench/public/ops-runner.ts`, so a verifier can read them?

## What works (source-verified)

- **Stance label: yes.** `season/attempt.ts` persists it on `AttemptManifest` (278, 351, 403, 668); `season/manifests.ts:51` pins the field; `season/reports.ts#adapterIdentity` (284) uses it for drift detection; `runner/results.ts#ResultProvenanceSchema` (209–210) and `#buildResultProvenance` (589) carry it; `validity/publish-gate.ts#parseAttempt...` (325–336) validates it. V1 fairness pins it across models (`validity/gates.ts:736, 751–752, 801, 807`) and `validity/disclosure.ts#assertFairnessSettings` (216, 243) checks it against the reference model. `lat.md/validity.md#Publication gates` documents this. A verifier can read the label.
- **Helpers: reachable.** `public/ops-runner.ts:3–17` re-exports `StanceSeparabilityReport`, `buildStanceSeparabilityReport`, `PERSONA_FALSIFICATION_REPORT`, `SEPARABILITY_THRESHOLD_PCT`, and `:216–222` re-exports stance primitives. `lat.md/public-api.md#API surface` is explicit that "An export makes a helper reachable, not authoritative: reachability still does not imply settlement authority."

## What is broken / missing for an AI agent

- **F2 + F3: `separable` verdict: no.** `ValidityEvidence.stanceSeparability` is optional (`validity/gates.ts:282`, `validity/evidence.ts:101`) and `buildValidityEvidence` attaches it only if a caller supplies it (evidence.ts:158–160). `collectAutomatedValidityEvidence` (458–506) never produces it, and no production caller of `buildStanceSeparabilityReport` exists. In a real season the bundle has no `separable`, `separabilityPct`, `featureSpread` or `duplicateGroups` field at all.
- `validity/gates.ts#evaluateFairness` (782–787) converts absence into a pass (`stanceSeparable = undefined || separable === true`, verdict string `not supplied`), and the field is not in the mandatory gate-id list (`validity/evidence.ts:405–425`). So the published V1 evidence can say "fair" while carrying no stance-separability proof.
- `public/ops-runner.ts` is the only "bundle" surface for these helpers; it does not assemble a fairness bundle itself. There is no exported function that returns `{ stance, separability }` evidence for a verifier to call.

## Fix

- In `src/farmbench/validity/evidence.ts#collectAutomatedValidityEvidence`, compute `stanceSeparability` from a stance-varying persona sweep and attach it to `ValidityEvidence`.
- In `src/farmbench/validity/gates.ts#evaluateFairness`, fail when `stanceSeparability === undefined` (or add a dedicated mandatory gate id) and publish the numeric `separabilityPct` and `distinctSignatures` in `evidence`.
- Add a public `buildStanceFairnessEvidence` in `public/ops-runner.ts` that returns the label plus the measured verdict, so an external verifier can read both from one call.

*Evidence: source-verified. No runtime probe was run.*
