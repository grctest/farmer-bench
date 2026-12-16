# Stage 8 - Evidence and settlement

## Does a fixed-seed 365-day year produce observable evidence that fairness is pinned?

**Partially (source-verified).**

- A fixed-seed season does produce the raw material: `planSeasonAttempts`
  expands the shared seed set, `commitEffectiveSeedSet` fingerprints it, and
  each attempt records stance/inspection in its manifest
  (`lat.md/season-workflows.md#Planning`).
- But the path from that material to a V1 pass is broken in this checkout:
  1. `createProductionVerifiers` receives `attempts` only from
     `ProductionVerifierInput.attempts` (production-verifiers.ts:45-46), and
     neither caller supplies it: `verifierInputFromArgs` in publish-gate.ts
     (190-230) and `productionInputFromArgs` in scripts/validity-gates.ts
     (510-531) omit it. So `fairness` is always `null`, and V1 always fails on
     the release path.
  2. The commitment recomputed is `commitSeasonSeed`, while the documented V1
     commitment is `commitEffectiveSeedSet`'s fingerprint.
- The `assertFairnessSettings` helper (disclosure.ts:223) that could pin the
  full model list has **no live caller** (grep over `src`/`scripts` outside
  tests finds only its definition).

## Settlement

No farm state is mutated by fairness evaluation. The decision it feeds is the
V1 gate, and today that decision is "fail" for every CLI release, which is
fail-closed but makes the gate unable to distinguish a fair season from an
unfair one.
