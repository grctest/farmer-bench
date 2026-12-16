# Findings and fixes - baseline recompute

## High

### H1. Non-recomputed baseline gate is still public

- Where: `src/farmbench/validity/baselines.ts#evaluateBaselineReleaseGate`
  (baselines.ts:210-237), exported via `src/farmbench/public/ops-validity.ts`.
- Effect: a consumer can get `pass: true` from supplied NAVs with no rerun -
  exactly the trust failure this lens audits.
- Fix: stop exporting it from the ops barrel, or rename it
  `evaluateSuppliedBaselineGate` and require callers to pass a
  `recomputed: true` marker that only `evaluateRecomputedBaselineReleaseGate`
  can set.

### H2. Baseline gate is invisible to `farmbench publish`

- Where: `src/farmbench/cli.ts:275-306` → `evaluatePublicationGate`
  (publish-gate.ts:48) has no baseline input; the gate runs only in
  `scripts/validity-gates.ts:630-650`.
- Fix: add an optional `baselineGate` section to `ValidityEvidence` (or a
  verifier hook) and fail V-check publication when supplied and failing.

## Medium

### M1. Injectable survivalist recompute can bypass the rerun

- Where: `RecomputedBaselineOptions.recomputeSurvivalistNav`
  (baselines.ts:95-101, used at 308-315).
- Effect: a caller can pass a function returning the claimed NAV. `null` fails
  closed, but any function is trusted.
- Fix: remove the option from the public path or require the function to return
  a `{navCents, finalHash}` pair that is also compared.

### M2. One-cent tolerance is applied to a rerun, so it only absorbs rounding

- Where: `HEURISTIC_NAV_TOLERANCE_CENTS = 1` (baselines.ts:104).
- Not a bug, but note that any future non-determinism in the driver would be
  masked for exactly one cent; the finalHash comparison is strict, so the pair
  is still safe.

## Low

### L1. Committed baseline covers one seed

- Where: `COMMITTED_BASELINE_GATE_INPUT.survivalistNavBySeed` (baselines.ts:132)
  has only `'1'`.
- Fix: add seeds 2 and 3 so a seed-specific regression cannot hide behind
  seed 1.
