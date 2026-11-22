# Stage 7 — Publication attempt

## The attempt

The persona does not fabricate attestations and has no model provider. The publication attempt therefore uses only evidence that can be assembled or supplied through the public tool surface:

1. Complete hand-assembled nine-section bundle → `bun scripts/validity-gates.ts evidence-full.json --pretty` → `publishable: true`, all gates pass, **exit 0**.
2. Same bundle with the V1 fairness section removed → **exit 1**, `V1.pass=false`, `"required evidence was not supplied"` (stage 6).
3. V1 present but every knob `null` → `evaluateValidityGates(...).find(V1).pass === true` — published as "fairness proven" (stage 4).
4. V1 carrying a **fabricated but internally consistent** commitment:

```
NO_VERIFIER true | MATCHING_VERIFIER true | MISMATCH_VERIFIER false | RELEASE_PATH true
EVIDENCE_NO_VERIFIER "2 models share the committed seed set, start state, prompt, rules,
  tools, settings and run knobs ..."
```

## Why a fabricated commitment publishes

- `evaluateValidityGates(evidence, verifiers = {})` (gates.ts:182-185) treats an absent `recomputeCommittedSeedSetHash` as success: `commitmentVerified = expectedSeedSetHash === undefined || (...)` (gates.ts:271-278).
- `validityReleaseReport(evidence)` (gates.ts:238-246) calls `evaluateValidityGates(evidence)` with **no verifiers**, so every production caller loses the recomputation branch. `scripts/validity-gates.ts` calls `validityReleaseReport` at lines 105, 175 and 293.
- `ValidityVerifiers` (gates.ts:89-97) is not re-exported by `src/farmbench/public/ops-validity.ts` (8-15, 43-46), so a consumer of the public ops facet cannot even type a verifier.
- `lat.md/validity.md#Independent verifiers` says "a missing verifier result fails closed". The code fails closed only when a verifier is supplied and returns `null`; an omitted verifier passes. The unit tests at `tests/unit/validity/validity-gates.test.ts:73-95` exercise the supplied-verifier branches, never the production no-verifier branch with a bad commitment.

## What is published

There is no publish command in the CLI (the sibling publication-gate audit records this); `validity:gates` is the nearest public decision surface and it returns exit 0 for the fabricated V1 bundle. A season report built by `season/reports.ts#collectSeasonEvidence` (lines 268-289) contains archives, exploits and dominance only — no fairness evidence — so an operator cannot audit the fairness claim from the artifact either.

## Verdict / fix

- **Works:** truly absent evidence is withheld (stage 6).
- **Broken:** present-but-unverifiable or null-valued fairness evidence is accepted. The agent cannot distinguish "fairness proven" from "someone typed matching strings".
- **Fix:** (a) add `verifiers: ValidityVerifiers` to `validityReleaseReport` and require `recomputeCommittedSeedSetHash` — treat absent as failure, not success; (b) export `ValidityVerifiers` from `public/ops-validity.ts`; (c) have `scripts/validity-gates.ts` build the verifier from the committed seed manifest (`season/manager.ts#commitSeasonSeedSet` and `engine/season-seed.ts#verifySeasonSeed`); (d) reject null/empty knobs before comparison (stage 4).
- **Evidence chain:** `scripts/validity-gates.ts:105,175,293` → `validityReleaseReport` (gates.ts:238) → `evaluateValidityGates` (gates.ts:182,271-278) → `RELEASE_PATH true`; `public/ops-validity.ts` (no `ValidityVerifiers` export).
