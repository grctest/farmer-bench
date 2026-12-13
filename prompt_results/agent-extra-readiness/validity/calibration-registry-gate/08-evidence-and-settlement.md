# Stage 8 - Evidence and settlement

Does a fixed-seed 365-day year produce observable evidence that both release paths agree, or is one advisory?

## What works

- Both verdicts are observable in the calibration report JSON (`scripts/calibration-report.ts:1410-1445`), and the script's exit code reflects their AND (`:1442-1448`) in a normal run.
- The registry gate has a live caller (`calibration-report.ts:1289-1292`), so it is not dead code.
- V8 evidence is consumed by the validity gate and appears in the publication decision output.

## What is broken or missing for an agent

1. **Advisory at publication.** The registry verdict never reaches `evaluateValidityGates` or `evaluatePublicationGate`; only band metrics do. The "agreement" is enforced in one script and ignored by the command that actually decides publication.
2. **No season settlement.** The registry claims come from catalog provenance and the source register, not from a `--seed 1` farm run; the agreement is not a property of a played season.
3. **Metadata gaps and provisional acceptance are not decision-bearing** (stage 3).
4. Runtime not re-probed: no claim is made about the actual calibration values of a 365-day season.

## How to fix

- Make the combined calibration verdict part of `ValidityEvidence` and require it in `evaluateCalibration`.
- Derive claims and observations from a completed run.
- Emit an explicit `agreement` field so disagreement is machine-readable.

## Evidence class

Source-verified. Runtime not re-probed.
