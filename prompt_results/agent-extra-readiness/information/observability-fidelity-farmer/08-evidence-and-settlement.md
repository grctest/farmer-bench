# Stage 8 — Evidence and settlement

**Question:** does a fixed-seed 365-day year produce observable evidence that fidelity is view-only, or does it leak into state?

## What works

- In source, canonical state, envelopes and settlement are fidelity-invariant; only prompt views and read payloads are projected. **[source-verified]**

## What is broken / missing

- Read payloads are not invariant (F1/F2), so "view-only" holds for canonical state but not for tool results. No runtime evidence was regenerated (bun unavailable). Verdict: canonical view-only with projected reads — stronger in docs than in code. **[source-verified]**

## How to fix

- Choose one contract: either remove read-payload projection (true byte-identical payloads) or amend `lat.md/providers.md#Fidelity and perturbation` to state that read views are projected while canonical state and mutation envelopes are identical, and fix pagination consistency (F2).
