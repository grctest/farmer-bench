# Stage 08 — Seed sets

## Promise

`scenarioSeedSet` expands deterministically (for example 200 seeds) with a canonical fingerprint.

## Observed

`src/farmbench/runner/scenario-library.ts#scenarioSeedSet` loads the scenario and emits `${scenario.seed}:001` … `${scenario.seed}:200`, with `fingerprint = canonicalHash({ scenarioId, seeds })`. Probe:

```
seedset 200 scenario-noop:001 70fedecac4481775
```

The default count is 200 and invalid counts throw `RangeError`.

## Verdict

**Works.** Deterministic, canonical and bounded.

## Fix

None.
