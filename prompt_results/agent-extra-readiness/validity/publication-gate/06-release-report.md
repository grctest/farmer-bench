# Stage 6 - Release report

Trace the aggregate release report; is publication denied when any required verifier is absent?

## Intended contract

`lat.md/validity.md#Publication and validity`: `validityReleaseReport` requires verifiers, missing or null verifier results fail V1/V3 closed, and `evaluatePublicationGate` refuses to publish without them. `lat.md/validity.md#Default and strict publication profiles` says the default still requires `report.publishable`, satisfied verifiers and complete evidence, while strict additionally requires all thirteen ids.

## What works

- `validityReleaseReport` (`src/farmbench/validity/gates.ts:559-568`) sets `publishable` only when every emitted result passes; there is no partial-credit path.
- `evaluatePublicationGate` (`src/farmbench/validity/publish-gate.ts:76-92`) ANDs four independent conditions: `report.publishable`, `productionVerifiersSatisfied`, `validityEvidenceComplete` and the strict-profile check. The reason string names the failing gate ids.
- `validityEvidenceComplete` (`src/farmbench/validity/evidence.ts:374-383`) re-evaluates the report and requires all mandatory gate ids to be present (`missingMandatoryGateIds`, default `requireAllGates = true`).
- `scripts/release.ts#runReleaseWorkflow` records `blockedBy` on the first nonzero step and additionally checks the flattened collection's `publishable` flag (`scripts/release.ts:290-312`).

## What is broken or missing for an agent

1. **Conditional gates do not block the default profile.** V10 is always injected, but V11 and V12 are absent from `MANDATORY_GATE_IDS` (`gates.ts:287-298`), so a default-profile publication can pass with no nightly harness and no disclosure evidence. That is documented as conditional, but the strict profile that would require them has no live caller (stage 7).
2. **The release workflow cannot produce a passing report.** As shown in stages 2-3, `validity:gates --collect` fails V1 (no rules hash), V3 (no archive verifier input) and V6 (engine probes added to evidence but not to the verifier). `scripts/release.ts:140-157` hardcodes those arguments, so the validity step deterministically blocks the release.
3. **`reason` can hide the verifier cause.** When `report.publishable` is false the reason is always "gates failed: ..." (`publish-gate.ts:81-85`), even if the real cause is a null verifier; the verifier reason branch (`:86-87`) is only reached when all gates pass.

## How to fix

- Add `--strict` to the CLI and pass the profile into `evaluatePublicationGate`, so V10-V12 can actually be required.
- Fix the release arguments (rules hash, archive dirs) or make the collection step derive them.
- Report both failed gates and unsatisfied verifiers in `reason`.

## Evidence class

Source-verified. Runtime not re-probed.
