# Stage 7 - Gate evaluation

Question: does `ValidityGateId` V9 fail closed on forbidden capabilities, exposed secrets, or missing declared-tool evidence?

## What works

V9 exists (`src/farmbench/validity/gates.ts:30`, name at `:279`) and `evaluateSecurity` (`gates.ts:930-953`) computes `clean = declaredToolsOnly === true && forbiddenCapabilities.length === 0 && exposedSecrets.length === 0`. It then requires a verifier: `recomputed = verifySecurity === undefined ? null : verifySecurity()`, `verified = recomputed !== null && clean(recomputed)`, and `pass = clean(security) && verified`. With no verifier V9 fails; with a verifier that returns a dirty report V9 fails; the evidence string names the missing/unavailable/present verifier.

The production verifier recomputes from the live registry and capability matrix (`src/farmbench/validity/production-verifiers.ts:82-92`), and `productionVerifiersSatisfied` also checks the recomputed security report. `ValidityEvidence.v9` is a `SecurityGateEvidence` (`gates.ts:188-192`, `:213`).

## What is broken

Nothing structural: V9 fails closed. Its secret channel is limited by the empty secret input (stage 4), and V9 says nothing about seed disclosure - that is V12 (stage 6).

## Fix

None for V9; see stages 4 and 6.

Runtime: not re-probed.
