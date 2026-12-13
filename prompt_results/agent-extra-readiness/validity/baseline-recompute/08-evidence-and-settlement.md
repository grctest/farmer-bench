# Stage 8 - Evidence and settlement

Does a fixed-seed 365-day year produce observable evidence that baselines were recomputed, or is the supplied evidence authoritative?

## What works

- The strict gate re-runs the shipped lifecycle drivers for the committed seed and 365 days (`src/farmbench/validity/baselines.ts:252-264`) and returns a structured `{pass, baselineIds, failures}` (`:135-140,285-290`).
- A failure is observable and blocking on the release step (`scripts/validity-gates.ts:687-688`).
- Fabricated NAV/hash rows are rejected with both supplied and measured values in the failure text (`baselines.ts:269-277`).

## What is broken or missing for an agent

1. **The gate is outside the V-set and optional.** `validityReleaseReport` never sees it, and the `farmbench` CLI has no baseline command; only `scripts/validity-gates.ts --baseline` runs it.
2. **The committed evidence fails its own rule** (survivalist 15,075,711c <= cash_out 17,243,161c; `baselines.ts:126,132,226-230`), so the observable evidence is currently a deterministic red rather than a proof of beatability.
3. **No settlement artifact.** The gate returns a verdict to stdout; nothing records it in `dist/release.json` beyond the step exit code.
4. Runtime not re-probed: no claim is made about the measured NAVs of the current drivers.

## How to fix

- Make baseline evidence a mandatory part of the validity report and record its measured values in the release artifact.
- Correct the committed baseline constant by regenerating it from the current engine.
- Expose the gate through `farmbench`.

## Evidence class

Source-verified. Runtime not re-probed.
