# Stage 5 — Fail-closed probe

## Question

With a null verifier result, does the gate fail closed or silently pass?

## Observed result (fixed-seed persona probe)

The same assembled evidence (built with `buildValidityEvidence` from a `--seed 1` persona run) was evaluated three ways:

| Evaluation | V1 | V3 | publishable |
|---|---|---|---|
| `validityReleaseReport(evidence)` — the production release function, no verifiers | **pass** | **pass** | **true** |
| `evaluateValidityGates(evidence, {recomputeCommittedSeedSetHash:()=>null, verifyArchive:()=>null})` | fail | fail | — |
| `evaluateValidityGates(evidence, {recomputeCommittedSeedSetHash:()=>matchingHash, verifyArchive:()=>matchingRoot})` | pass | pass | — |

Exact probe fields:

- `releaseWithNoVerifiers.publishable: true`, `gatePass: ['V1:true',...,'V9:true']`, `releaseFnArity: 1`.
- `withNullVerifierResults.v1Evidence: 'commitment present=true; commitmentVerified=false; models=1; mismatches=none'`.
- `withNullVerifierResults.v3Evidence: 'failed archives: run-1'`.

The CLI confirmed the same result through the public tool surface: `bun run validity:gates /var/tmp/opencode/evidence.json` exited **0** with `publishable: true` even though the seed hash and archive root were strings I invented for this probe.

## Interpretation

The documented guarantee ("a missing verifier result fails closed", `lat.md/validity.md#Independent verifiers` line 46) holds **only when a verifier function is supplied and returns `null`**. In the actual release path no verifier function exists, so the "missing" value is `undefined`, which the code explicitly treats as success:

- `src/farmbench/validity/gates.ts#evaluateFairness:271-278` — `expectedSeedSetHash === undefined ? undefined : recompute...` and `commitmentVerified = expectedSeedSetHash === undefined || (...)`. With no verifier, `commitmentVerified` is `true`.
- `src/farmbench/validity/gates.ts#evaluateArchives:350` — `if (verifyArchive === undefined) return false;` inside a `.filter(...)` whose `true` means "failed". Undefined verifier therefore means "not failed".
- `src/farmbench/validity/gates.ts#validityReleaseReport:238-246` — never passes a verifier, so the fail-open branch is the only branch reachable from publication.
- `tests/unit/validity/validity-gates.test.ts:106-109` asserts the unverified V3 gate passes, locking the behavior in.

## Fix

1. Make `undefined` and `null` verifier results both fail closed: in V1, `if (recomputeCommittedSeedSetHash === undefined) return {pass:false, evidence:'no independent seed commitment verifier'}` before computing `commitmentVerified`; in V3, `if (verifyArchive === undefined) return {pass:false, evidence:'no independent archive verifier'}` before filtering.
2. Thread mandatory verifiers through `validityReleaseReport(evidence, verifiers)` and all of its live callers (`evidence.ts:81,89`; `scripts/validity-gates.ts:105,175,293`).
3. Update the V3 unverified test to `expect(unverified?.pass).toBe(false)` and add a release-level probe test.

## Evidence citations

Probe fields `releaseWithNoVerifiers`, `withNullVerifierResults`, `withRealVerifierResults`, `releaseFnArity`; CLI `validity-gates <evidence.json>` exit 0; `lat.md/validity.md#Independent verifiers:41-46`; `src/farmbench/validity/gates.ts#evaluateFairness:249-290`, `#evaluateArchives:336-368`, `#validityReleaseReport:238-246`; `tests/unit/validity/validity-gates.test.ts:73-125`.
