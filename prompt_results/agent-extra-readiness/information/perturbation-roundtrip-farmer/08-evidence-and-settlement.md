# Stage 8 — Evidence and settlement

**Question:** does the named probe show the renamed run settling to the same canonical state, or a silently different one?

## What works

- Source-level translation is canonical and reversible, so a silent divergence is not indicated by static tracing. **[source-verified]**

## What is broken / missing

- No probe was executed (bun unavailable, no provider authorization), no cross-profile verifier exists (F2), and the `units` profile is unusable as written (F1). Verdict: name round-trip plausible in source, unverified and partially uncallable. **[source-verified]**

## How to fix

- Implement the F1 schema alias + F2 verifier, then run the named `bun run ... --perturbation baseline|renamed` probe at `--seed 1` and commit canonical-hash equality evidence.
