# Stage 6 — Verifier

**Question:** does an independent verifier recompute roots and fail closed on a canonical mismatch between profiles?

## Documented intent

- `lat.md/validity.md#Independent verifiers` (line 67–69): "Gates accept verifiers so published evidence is recomputed, not trusted"; `ValidityVerifiers` supplies "an optional `verifyProfileParity` for baseline-versus-renamed canonical hashes."
- `lat.md/design-decisions.md` (line 63): missing evidence sections fail closed; V1/V3 require independently recomputed commitment/root.

## Source trace (source-verified)

- `src/farmbench/validity/gates.ts#ValidityVerifiers` (lines 131–162) declares:
  - `verifyProfileParity?: (baselineHash, perturbedHash) => boolean` (lines 138–141)
  - `requireProfileParity?: boolean` (line 161)
- `src/farmbench/validity/gates.ts#evaluateValidityGates` (lines 478–603) wires V12 only when `evidence.disclosure` is supplied, passing `verifiers.verifyProfileParity` and `verifiers.requireProfileParity` to `evaluateDisclosure` (lines 590–601).
- `src/farmbench/validity/gates.ts#evaluateDisclosure` (lines 670–710):
  - `let profilePass = !requireProfileParity;` and `profileDetail = requireProfileParity ? 'profile missing' : 'not supplied'` (lines 691–692).
  - The verifier is consulted **only** when `disclosure.profile` is present (line 693). Otherwise the gate passes with `profileParity=not supplied`.
  - Even when a profile object is present, a missing verifier sets `profilePass = false` / `'verifier missing'` (lines 695–697) — the one genuinely fail-closed branch.
- `src/farmbench/validity/production-verifiers.ts#createProductionVerifiers` (lines 95–172): the returned `verifiers` object (lines 138–155) includes seed, archive, rules, scoring, security, coverage, exploits, nightly, executedCoverage, fairness and dominance — but **not** `verifyProfileParity` and **not** `requireProfileParity`.
- Repo-wide grep: `verifyProfileParity` appears only in `gates.ts` (type + evaluateDisclosure) and no `requireProfileParity` is set by any caller, including `scripts/`.
- Live caller chain on the release path: `scripts/release.ts` / `scripts/validity-gates.ts` → `src/farmbench/validity/publish-gate.ts#evaluatePublicationGate` → `evaluateValidityGates` (`gates.ts:478`) → V12 `evaluateDisclosure` (`gates.ts:595`) → `verifyProfileParity` = `undefined`.

## What works

- The hook exists in the type and `evaluateDisclosure` fails closed *if* a profile object is supplied without a verifier. That is the correct shape for independent recomputation.
- All other production verifiers (V1 seed commitment, V3 archives, V9 security, V13 coverage) are supplied and fail closed when absent, so the general "recompute, don't trust" pattern is real.

## What is broken or missing

**F1 (HIGH): the profile-parity verifier has no production implementation and V12 passes vacuously.**
- Without a `disclosure.profile` object and with `requireProfileParity` defaulting to false, `profilePass` is true and the evidence string says `profileParity=not supplied`.
- No module defines `verifyProfileParity`; the release path cannot compare a baseline hash to a renamed hash at all.
- Consequence: a canonical mismatch between `baseline` and `renamed` profiles would **not** be caught by any publication gate. This is precisely the guarantee the prompt asks stage 6 to verify.

## Fix (exact)

1. In `src/farmbench/validity/production-verifiers.ts#createProductionVerifiers`, add to the returned `verifiers` object:
   ```ts
   verifyProfileParity: (baselineHash, perturbedHash) =>
     baselineHash.length > 0 &&
     perturbedHash.length > 0 &&
     baselineHash === perturbedHash,
   ```
   sourcing the two hashes from a deterministic paired probe (see F8) rather than trusting submitted labels. Add an optional input such as `profileHashes?: { baseline: string; renamed: string }` to `ProductionVerifierInput` and return `null`/false when absent so it fails closed.
2. Set `requireProfileParity: true` on the release path when a run config declares a perturbation profile pair; keep the library default false only for unit tests.
3. Ensure `src/farmbench/validity/publish-gate.ts#evaluatePublicationGate` forwards the production verifier into `evaluateValidityGates` and that `productionVerifiersSatisfied` checks the parity result when V12 evidence is present.
4. Add a committed `--seed 1` artifact that supplies `disclosure.profile = { baselineHash, perturbedHash }` (F8).
