# Stage 8 — Evidence and settlement

Does the named probe show the renamed run settling to the same canonical state, or a silently different one?

## What works

- The translation chain is explicit and auditable: `translatePerturbedCall` (`perturbation.ts:169`) called at `session.ts:829`, with canonical args hashed at 831-833 and passed to `invokeBatch` at 844. **[source-verified]**
- `parsePerturbationProfile` and `isPerturbationProfile` (`perturbation.ts:90-106`) reject unknown profile labels before any transformation. **[source-verified]**

## What is broken / missing

- No probe result is available in this environment (`bun` unavailable, no provider authorization), and no shipped scripted driver exercises perturbed names. **[environment-verified]**
- The missing verifier (06-verifier.md) means even a future observed mismatch would not fail a publication gate. **[source-verified]**

## Fix

Publish a `perturbationParity` evidence artifact produced by a provider-free scripted run and gate V1 on it.
