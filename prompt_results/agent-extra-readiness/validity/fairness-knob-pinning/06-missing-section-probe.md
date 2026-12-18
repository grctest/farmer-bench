# Stage 6 - Missing-section probe

Operator constraints forbid running tests, so this probe is a static evaluation of the gate functions. The verdict for each case follows directly from `src/farmbench/validity/gates.ts#evaluateValidityGates`, `#validityReleaseReport`, `src/farmbench/validity/evidence.ts#validityEvidenceComplete` and `src/farmbench/validity/publish-gate.ts#evaluatePublicationGate` (`allowed = report.publishable && verifiersSatisfied && evidenceComplete && !strictProfileFailed`).

## Case A - the whole `v1` section is missing

- `evaluateValidityGates` -> `gate('V1', missing())` -> `{ pass: false, evidence: 'required evidence was not supplied' }`.
- `validityReleaseReport.publishable` = false (every result must pass).
- `validityEvidenceComplete` = false: `MANDATORY_GATE_IDS` includes `V1`.
- `evaluatePublicationGate.allowed` = false in both profiles.
- **Verdict: fails closed.** Works as documented.

## Case B - `v1` present, one run knob null

- `knobsSet` false -> `knobsPresent` false -> V1 fails.
- **Verdict: fails closed.** Works.

## Case C - `v1` present, models disagree on one knob

- `mismatches` non-empty -> V1 fails.
- **Verdict: fails closed.** Works.

## Case D - `v1` present, `promptHash` / `toolsHash` / `settingsHash` / `startStateHash` omitted

- `mismatches` compares `undefined` with `undefined` and treats them as equal; `knobsSet` does not look at hashes; `rulesBound` still needs `rulesHash`.
- With a valid `rulesHash`, commitment, scoring hash and a matching `--attempts` manifest, **V1 passes**.
- **Verdict: fails open by shape.** This is F-03.

## Case E - `--attempts` missing (fairness verifier returns null)

- `fairnessVerified` false -> V1 fails.
- **Verdict: fails closed.** Works.

## Case F - `--season-seed` missing

- `seasonSeedCommitment` null -> `commitmentVerified` false -> V1 fails.
- **Verdict: fails closed.** Works.

## Case G - `disclosure` (V12) section missing

- `evaluateValidityGates` appends no V12 result at all (conditional section).
- Default profile: `publishable` can still be true if all other gates pass; `validityEvidenceComplete` does not require V12 because it is not in `MANDATORY_GATE_IDS`.
- Strict profile (the `farmbench validity`/`publish` CLI default, `src/farmbench/cli.ts` lines 275-280): `isStrictReleaseProfile` requires all thirteen ids among passing gates -> `strictProfileFailed` -> `allowed` false.
- **Verdict: conditional.** The library default lets the check disappear; the CLI default refuses. This is F-06.

## Case H - `nightly` (V11) missing and no `--collect-harness`

- Same conditional shape as Case G; with `--collect-harness` the production verifier supplies the nightly evidence and V11 is evaluated.

## Case I - `v10` missing

- `evaluatePublicationGate` always injects `v10: { rankedAttemptCount: input.rankedAttemptCount ?? rankedAttemptCount ?? 0 }`; with no `--board` this is 0, `isSmallRankedSample(0)` is true, and the verifier returns null.
- **Verdict: fails closed.** Works.

## Case J - `stanceSeparability` missing

- `stanceSeparable` defaults to true.
- **Verdict: fails open.** This is F-12.

## Case K - advisory sections (`authority`, `portableSeals`, `architecture`, `operatorEvidenceIntegrity`)

- Documented as advisory: absent means no extra output, and `allowed` does not consult them (`src/farmbench/validity/publish-gate.ts` lines 115-148).
- **Verdict: by design, not a gate.** Not a fairness finding, but note that `portableSeals` is the only cross-machine seal check and it is optional.

## Case L - malformed `v1` (missing `committedSeedSetHash`, non-array `models`, null model entry)

- `evaluateFairness` dereferences `evidence.committedSeedSetHash.length` / `models.filter` / `model.inspectionProbability`; a malformed JSON file throws a `TypeError` out of the gate. The CLI catches it and exits 2 with `validity evidence error: ...`.
- **Verdict: fails loud, not as a red gate.** This is F-16.

## Conclusion on the "suspected dead/advisory seam"

The seam is real but narrower than suspected: for V1-V9 and V13, a missing *section* does produce a failing gate and blocks publication. The holes are (a) sub-fields of `v1`, where omission is silently equal, (b) V11/V12 under the library default profile, and (c) `stanceSeparability`, where absence is treated as pass. See F-03, F-06 and F-12.
