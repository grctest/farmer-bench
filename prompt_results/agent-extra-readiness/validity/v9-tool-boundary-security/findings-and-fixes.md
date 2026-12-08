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
- Re-verified: `src/farmbench/validity/capabilities.ts:324-327` (empty defaults), `scripts/release.ts:140-169` (no `--secret` in either validity step), `src/farmbench/validity/publish-gate.ts:211` (`--secret` is the only source) (source-verified).
- Improved fix: even when an operator passes `--secret`, only the claimed evidence scan receives it. `scripts/validity-gates.ts#productionInputFromArgs` (`:494-515`) builds the verifier input from seed/salt/archive dirs only, although `ProductionVerifierInput` accepts `secrets`/`publicPayloads` (`production-verifiers.ts:38-39`). Thread the same secret and payload values into both `collectAutomatedValidityEvidence` and `createProductionVerifiers`, so the recomputed V9 record and the claimed record are measured from the same inputs. Regression: a secret present in a payload fails V9 through both the claimed and the recomputed record; a clean payload with the same secret list still passes.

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
- Re-verified: `src/farmbench/validity/gates.ts:287-298` (V12 not mandatory), `:540-551` (V12 only when supplied), `:611-651` (no adapter argument); `src/farmbench/validity/disclosure.ts:177-201` (source-verified).
- Improved fix: adding V12 to `MANDATORY_GATE_IDS` first would make every release unpublishable, because no automated producer of `evidence.disclosure` exists - `collectAutomatedValidityEvidence` (`evidence.ts:360-461`) never sets it, and `runCollection` has no `--transcript`/`--seed` disclosure inputs. Sequence it: (1) add a disclosure evidence producer fed by the operator-held season seed and the paired transcripts; (2) only then make V12 mandatory. Also note `farmbench publish` always calls `evaluatePublicationGate` with the default profile (`cli.ts:273-279`, `publish-gate.ts:47-80`), so a strict-profile-only requirement would not affect the publish CLI at all. Regression: without disclosure evidence the release stays blocked with a named V12 section; with a clean artifact and matching transcripts it passes; a leaked seed fails.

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
- Re-verified: `src/farmbench/validity/gates.ts:930-953` (clean-only comparison, no field equality) (source-verified).

## New findings (enhancement pass)

## NEW-01 - Low - `aggregatePreflightChecks` silently ignores its `declaredToolsOnly` input

- **Severity:** Low
- **Evidence class:** source-verified
- **File/symbol:** `src/farmbench/validity/capabilities.ts#aggregatePreflightChecks` (`capabilities.ts:215-268`); test caller `tests/unit/validity/scoring-validity.test.ts:519-536`.
- **Why:** `declaredToolsOnly` is a required input field (`capabilities.ts:217`) but the body never reads it; `capabilitiesOk` and `pass` come from a fresh `capabilityEnforcementReport` over the live registry (`:244-257`). A caller that passes `declaredToolsOnly: false` expecting preflight to fail still gets `pass: true` when the measured boundary is clean (the test at `:529-541` only observes the context-window failure). The function also has no production caller - only tests - so the API's advertised input is purely misleading.
- **Exact fix:** either remove `declaredToolsOnly` from the input type and callers, or compare it with the measured value and add an error when they disagree (`caller declaredToolsOnly=false but measured boundary is clean`).
- **Positive regression:** a caller passing the measured value (`true`) gets the same aggregation as today.
- **Negative regression:** a caller passing `false` while the measured boundary is clean no longer gets a silent pass - it fails with an explicit mismatch error (or no longer compiles after the parameter is removed).

## Enhancement pass summary

| ID | Original severity | Disposition | Current evidence |
|---|---|---|---|
| F13-1 | Medium | Confirmed | `capabilities.ts:324-327`; `release.ts:140-169`; `publish-gate.ts:211` |
| F13-2 | Medium | Confirmed | `gates.ts:287-298`, `:540-551`, `:611-651`; `disclosure.ts:177-201` |
| F13-3 | Low | Confirmed | `gates.ts:930-953` |
| NEW-01 | - | New (Low) | `capabilities.ts:215-268`; test caller only |

Counts: 3 confirmed, 0 corrected, 0 invalidated, 0 superseded, 0 needs-runtime, 1 new.

Fix assessment: F13-3 is valid as written. F13-1 and F13-2 are directionally right but incomplete (see their `Improved fix:` lines): the secret values must reach the verifier as well as the evidence scan, and V12 cannot become mandatory before a disclosure evidence producer exists.
