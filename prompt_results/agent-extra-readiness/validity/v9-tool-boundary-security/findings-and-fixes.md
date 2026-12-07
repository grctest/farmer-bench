# Findings and fixes

Ranked by severity. Every finding cites a file/symbol and its caller chain.
No dispatcher probe was run (not authorized), so none are marked
runtime-probed.

## F13-1 — Medium — Release path never supplies secrets to the V9 scan

- Severity: Medium
- Evidence class: source-verified
- File/symbol: `src/farmbench/validity/capabilities.ts#capabilityEnforcementReport`
  → `#secretExposureScan`; caller chain
  `scripts/release.ts#RELEASE_COMMANDS` (`validity-gates --collect`,
  `validity-publish`) → `scripts/validity-gates.ts#runCollection` →
  `createProductionVerifiers` / `collectAutomatedValidityEvidence`.
- Why: `secretExposureScan` only reports a secret it was given, and the
  default list is `[]` (`capabilities.ts:324-327`). The release commands pass
  no `--secret`, and `publish-gate.ts#verifierInputFromArgs` reads secrets only
  from `--secret` (`publish-gate.ts:211`). So V9's secret clause can never
  fail on the default release path even if a credential is embedded in a
  public payload.
- Exact fix: in `scripts/release.ts`, thread the operator secret(s) into the
  `validity-gates --collect` and `publish` invocations (e.g. from
  `FARMBENCH_RELEASE_SECRETS`), or have `createProductionVerifiers` pull the
  configured credential values from `loadSettings()` and pass them as
  `secrets`. Keep them out of any written artifact.
- Positive regression: supply a known dummy secret and a public payload
  containing it; `runCollection` must report `v9.exposedSecrets` non-empty and
  exit nonzero.
- Negative regression: supply no secret and a clean payload; V9 stays green so
  the change does not create false positives.

## F13-2 — Medium — Seed disclosure / prompt parity are not release blockers by default

- Severity: Medium
- Evidence class: source-verified
- File/symbol: `src/farmbench/validity/disclosure.ts#promptParityGate`
  → `#evaluateDisclosureGate` → `src/farmbench/validity/gates.ts#evaluateDisclosure`
  (V12).
- Why: V12 is emitted only when `evidence.disclosure` is supplied
  (`gates.ts:540-551`), and V12 is absent from `MANDATORY_GATE_IDS`
  (`gates.ts:287-298`), so the default release profile can publish without any
  seed-disclosure or parity evidence. `gates.evaluateDisclosure` also never
  passes the `adapter` argument, so `detectAdapterDrift` /
  `assertSameAdapterEntry` are never reached on the release path.
- Exact fix: add `V12` to `MANDATORY_GATE_IDS` (or have `runCollection`
  always populate `disclosure` from the season transcripts and seed
  commitment), and pass `{ official, candidate }` provenance into
  `evaluateDisclosureGate` from `production-verifiers.ts`.
- Positive regression: a leaked seed in a public artifact makes V12 fail and
  blocks publication.
- Negative regression: a clean artifact and matching transcripts keep V12
  green.

## F13-3 — Low — V9 verifier checks cleanliness, not equality

- Severity: Low
- Evidence class: source-verified
- File/symbol: `src/farmbench/validity/gates.ts#evaluateSecurity`.
- Why: `verified = recomputed !== null && clean(recomputed)` does not require
  the recomputed record to equal the claimed `security` (beyond both being
  clean). This is safe for pass/fail, but the evidence text cannot prove the
  claimed record was the one measured.
- Exact fix: compare `recomputed` to `security` field-by-field and include the
  comparison in the evidence string.
- Positive regression: a stub claiming `declaredToolsOnly:true` while the
  measured record is `false` fails.
- Negative regression: matching records still pass.
