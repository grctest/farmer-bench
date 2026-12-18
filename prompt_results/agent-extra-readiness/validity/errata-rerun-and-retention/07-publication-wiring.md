# Stage 7 - Publication wiring

## What this stage asks

Does any release path refuse stale evidence after a rule change or a bad replacement?

## What the docs promise

`lat.md/validity.md#Publication gates` (lines 7-11) and `#Publication and validity` (lines 71-77): `validityReleaseReport` requires verifiers and sets `publishable` only when every gate passes; `evaluatePublicationGate` refuses to publish without them; the strict profile requires all thirteen gate ids.

`lat.md/cli-and-operations.md#Command surface` (lines 71-81 in the file): `validity`/`publish` call the publication gate "with the strict profile by default (`--profile default` opts out)".

## What the code does

### The gate is strict about gates, blind to errata

`src/farmbench/validity/publish-gate.ts#evaluatePublicationGate` (lines 63-149):

- parses the caller-supplied evidence JSON (69-79);
- builds production verifiers (80-86) and adds the optional V10 board-count verifier (87-90);
- evaluates gates (91), verifier satisfaction (92) and completeness (93);
- applies the strict profile (94-102);
- `allowed = report.publishable && verifiersSatisfied && evidenceComplete && !strictProfileFailed` (98-102).

It imports no errata, retention or bundles module. A grep over `publish-gate.ts` for `errata|retention|replacement|requiresRerun|detectAdapterDrift` returns nothing (apart from unrelated names). So a rule change or a bad replacement is simply not an input.

### `farmbench publish` defaults to strict, and strict cannot pass from collected evidence

`src/farmbench/cli.ts#runCli` (lines 275-314) sets `profile = requestedProfile === 'default' ? 'default' : 'strict'`, so `farmbench publish --evidence x` is strict. Strict requires all 13 gate ids among passing results (`src/farmbench/validity/gates.ts#isStrictReleaseProfile`, lines 356-361, against `STRICT_RELEASE_GATE_IDS`, 340-354).

V12 cannot be produced by any collector (stage 2, M-1), and `scripts/validity-gates.ts#normalizeEvidenceBase` rejects a `v12` section. So `farmbench publish` with collected evidence always fails strict on V12. The release workflow's own `validity-publish` step (`scripts/release.ts#RELEASE_COMMANDS`, lines 158-170) uses this default and therefore cannot pass. The workable route is `--profile default`, which drops the V12/drift requirement entirely.

This is a fail-closed dead end rather than an unsafe pass, but it forces operators onto the weaker profile, where no drift, errata or retention check exists.

### The release wrapper's rerun gate is real but disconnected

`scripts/release.ts#runReleaseWorkflow` (lines 194-332) blocks on `rule-change-rerun` when `evaluateRuleChangeRerun` fails (284-289). But:

- the rerun manifests come from `--rerun-evidence` JSON (`parseRerunEvidence`, 575-643), not from the `--board`/`--attempts`/`--evidence` files the later publish step consumes;
- `pass` requires only one fresh manifest (`fresh.length > 0`, line 114);
- the errata register is not consulted (`ERRATA_VERSION_POLICY.requiresRerunForRuleChange` is the only register-related read, line 82);
- the publish step is a separate command, and nothing re-checks the rerun decision against it.

So a stale evidence file can be paired with one fresh manifest and still be published in the same release sequence.

### Verifier asymmetry

`src/farmbench/validity/production-verifiers.ts#createProductionVerifiers`:

- `rulesHash` is whatever the caller passed (`--rules-hash`/`FARMBENCH_RULES_HASH`, publish-gate.ts lines 231-232, 108-111);
- `scoringHash` is the live `SCORING_POLICY_HASH` (line 120).

V1 therefore binds scoring to the running policy but not rules to the running engine, and the catalog hash is not bound at all (H-2).

### Adjacent advisory fields

Even the evidence fields that sound like they should matter are advisory in `evaluatePublicationGate`: `authority`, `portableSeals`, `calibrationBlockers` and `operatorEvidenceIntegrity` are only attached to the result after shape checks (lines 115-147) and never consulted in `allowed` (98-102). `portableSeals.matches` can be false and publication still proceeds.

## Findings

| Id | Severity | Finding |
| --- | --- | --- |
| H-1 | High | `evaluatePublicationGate` - the function behind both `farmbench validity` and `farmbench publish` - consults no errata, rerun or retention rule. Rule-change rerun lives only in `scripts/release.ts#runReleaseWorkflow`. |
| H-2 | High | The publication gate's rules binding is operator-supplied (`--rules-hash` -> `recomputeCommittedRulesHash`), while scoring is live-bound; catalog hash is bound by no gate. Stale evidence passes by repeating its old rules hash. |
| M-9 | Medium | `farmbench publish` defaults to the strict profile, but V12 is uncollectable, so strict publication can never pass from collected evidence; the only working route is `--profile default`, which removes the drift check. |

## What works

- Verifiers are mandatory on the release path: a missing archive/seed verifier fails V1/V3 closed.
- `farmbench publish` is an explicit dry run and emits no artifact (`src/farmbench/cli.ts`, lines 294-306).
- The strict profile does fail closed when gates are missing.

## How to fix

- Thread an errata/rerun input into `evaluatePublicationGate` and refuse when `errataGateEvidence(ENGINE_VERSION, changedRules, ERRATA_REGISTER).requiresRerun` is true without fresh run evidence (reuse `scripts/release.ts#evaluateRuleChangeRerun` after moving it into `src/`).
- Derive `rulesHash` from the attempt manifest or a live engine source hash instead of a CLI echo; add a catalog-hash verifier.
- Give V12 a real producer (see M-1) or remove it from `STRICT_RELEASE_GATE_IDS`; do not rely on `--profile default` as the escape hatch.
- Require `portableSeals.matches === true` when a seal is declared, and treat `authority`/`operatorEvidenceIntegrity` failures as blocking when supplied.
