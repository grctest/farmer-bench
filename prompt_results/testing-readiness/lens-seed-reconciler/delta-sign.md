# Delta sign — lens-seed reconciler

审计路径 3: careful/control deltas must have the sign the prose claims for the mechanic.

## Intent (lat.md)

`lat.md/validity-evidence.md#Counterfactual lens harness` states each lane asserts a strictly positive NAV-or-cash delta. `lat.md/v6-remediation.md#Evidence and counterfactual lanes` says `pass` is set only when careful minus control is strictly positive.

## Current source

- `src/farmbench/runner/scenario-library.ts:766-785` — `lensMetric` computes `carefulValue - controlValue` on the spec's metric (`nav` or `cash`).
- `src/farmbench/runner/scenario-library.ts:821-825` — `deltaCents: metric.delta`, `pass: metric.delta > 0`, plus `proxy` when the spec marks an advisory seam.
- `scripts/check-reference-year.ts` — `assertLensCounterfactualDelta` re-checks recorded deltas against a fresh replay and fails on drift or non-positive delta.

## Observed state / rejection codes / score effect

- **committed-artifact:** all 120 rows have `deltaCents > 0`; minimum is `4,946`; every row has `pass: true` (implied by positive delta). No negative or zero delta published.
- **source-verified:** `pass` is derived from the recomputed delta, not stored independently; a sign error would fail the published gate.
- **runtime-probed:** replay unavailable (Bun-only driver stack); conclusion is committed-artifact + source-verified.
- **Rejection codes:** none emitted for a negative delta — `pass: false` would simply be published; the gate would fail closed on a committed mismatch.

## Verdict

**GUARDED / PASS.** Delta signs match the prose claim and the code derivation. No finding on this path.

## Fix (proposal only)

None required. Keep `pass: metric.delta > 0` and the gate's drift check; do not edit the artifact to force a sign.

**Evidence:** committed-artifact + source-verified.
