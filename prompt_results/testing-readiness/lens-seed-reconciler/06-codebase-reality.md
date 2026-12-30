# Codebase reality check

Source inspection and runtime probes of the validity/evidence path that is supposed to make lens seeds authoritative. Evidence: `source-verified` and `runtime-probed`.

## `docs/reference/scripted-year-baseline.json`

- Schema-valid (`Test: reference-prose.test.ts` passes), 120 lens entries, all `seed: "3"`.
- Contains no `artifactHash` seal, and no per-lens `profitable` field.
- Seven entries carry `proxy: true`; source declares nine `proxyLens` specs. `ambient-humidity-aeration-farmer` and `54-net-metering-farmer` are `proxy: true` in `src/farmbench/runner/lifecycle-drivers-environmental.ts` but omit `proxy` in the artifact.

## `src/farmbench/validity/counterfactual.ts` and `src/farmbench/validity/evidence.ts#buildValidityEvidence`

- `buildValidityEvidence` (line 119) does not read the artifact and does not consume `lensCounterfactuals`. It only maps caller-supplied sections (`v1`–`v13`); a missing section stays absent so the gate fails closed.
- `multiSeedLensResults` (line 355) and `multiSeedLensSweep` (line 194) are separate replay helpers; the 120 published lenses are recomputed by `runAllLensCounterfactuals` (`scenario-library.ts`), not by `multiSeedLensResults`.
- `labelCounterfactualExperiment`/`compareArchivedOutcomes` require a retained official hash and mark `ranked: false`; they do not validate lens seed profitability.

## `src/farmbench/engine/scoring.ts#scoreFarmRun`

- `profitCents = terminal.total - opening.total` and `profitable = profitCents > 0` (lines 1464–1470). The scoring identity is correct and matches the artifact's arithmetic; the artifact mismatch is in the replayed state (opening/terminal NAV, outcome), not the formula.
- `cropAssetValues` (line 1580) calls `zoneCropValues` before falling back to `field.cropStand`. This is why `cropTransform`'s field-level stand is ignored when zone stands exist (see [04-delta-signs.md](04-delta-signs.md)).

## `src/farmbench/validity/gates.ts#evaluateValidityGates`

- `evaluateValidityGates` (line 566) runs V1–V9 and V13; `evaluateReference` (line 1049) checks the supplied `ReferencePolicyEvidence` against a recomputed object and requires `ticks === 1460`, finite NAV, `viable`, and field equality.
- Runtime probe with `referencePolicyEvidenceFromArtifact()` as both evidence and verifier returned **V5 `pass: true`** (`profitable=false`, `attempts=3`, `attemptsHash=b2d419cc...`). V5 does not require `profitable: true`.
- V5 never inspects `lensCounterfactuals`; a stale 120-lens artifact therefore cannot fail any publication gate. `evaluateValidityGates` itself also returns only the gates it has evidence for, so an omitted lens section is invisible rather than failing.

## `src/farmbench/validity/reference-sample.ts`

- `resolveReferenceSampleGate` (line 143) compares only `seedSamples` against `attempts` (`finalHash`, `outcome`, `navCents`, `profitCents`, `harvestedCropLots`, `profitable`). `lensSamples` are included in the attestation fingerprint but are **not** compared to the committed `lensCounterfactuals` by the gate.
- `collectPartialReferenceEvidence` (line 183) samples up to three seeds and five lenses; it could attest matching lens samples while the other 115 are stale.

## `scripts/check-reference-year.ts`

- It recomputes the 3 attempts and all 120 pairs and compares `deltaCents`, `seed`, `carefulHash`, `controlHash`, `metric`, and `pass` (`recordDrift` and `assertLensCounterfactualDelta`).
- It does **not** compare `proxy`; the two missing proxy flags would not be caught even if the hashes matched.
- Given the current replays, the full check would report: attempt `finalHash`/`outcome`/NAV drift, 85 lens delta drift rows, 120 careful/control hash drift rows, and 12 `counterfactual failed the NAV/cash ordering` problems.

## `src/farmbench/runner/scenario-library.ts`

- `runLensCounterfactual` (line 896) computes `pass: metric.delta > 0` and returns the result; it does not throw or reject on a non-positive delta or equal hashes.
- `assertLensCounterfactualDelta` (line 989) rejects non-positive `pass` and field drift, but does not assert `carefulHash !== controlHash`.
- `selectLensCounterfactualSeed` (line 867) always falls back to `'3'`; there is no `throw` or error code when no seed is profitable.

## Verification posture

- `tests/unit/counterfactual-harness.test.ts` already contains a fresh-replay equality test (`committed reference deltas match a fresh replay`, lines ~110–136) and a `delta > 0` test for all 120 lenses. Both should fail on the current tree; only the two lightweight structural tests were run here (`publishes one unique spec` and `rejects unknown lens ids` passed).
- `tests/unit/validity/reference-prose.test.ts` passes because it compares the artifact to the prose, not to a fresh replay.
