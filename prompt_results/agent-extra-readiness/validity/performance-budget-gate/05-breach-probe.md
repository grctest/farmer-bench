# 05 — Breach probe

## Scope

Inflate one p95 past the tolerance; does `comparePerformanceProfile` report a
failure?

## Probe

Constructed a valid seven-label profile with every label inside its baseline,
then inflated `scoring_full.p95Ms` from 1 to 751 (`250 × 3 = 750` is the limit):

```json
{
  "pass": false,
  "failures": ["scoring_full: p95 751ms > 750ms"]
}
```

`performanceProfileGate(inflated, { strict: true })` returned the same failure
with `strict: true`. `comparePerformanceProfileStrict` similarly fails.

## CLI exit path

`scripts/validity-gates.ts#runProfile` (`:279–347`) computes:

```ts
const profileGate = performanceProfileGate(profile, { strict: true });
// ...
pass: labelCoverage.pass && parityView.pass && comparison.pass
// ...
return artifact.pass ? 0 : 1;
```

So the current `--profile` command does return exit 1 on a baseline breach. The
older claim (seen in `ux_playwright/specs/.../14-performance-budget-gate-farmer.e2e.ts`)
that `--profile` "exits 0 on a breach" is stale relative to this tree.

## Gap

There is no CLI flag or tool to supply an inflated profile; the breach probe is
only possible by importing the module (as done here) or writing a test. No
gameplay tool/route exposes a p95 value to inflate. The *comparison* is correct;
the *agent-facing breach probe* does not exist (F-05).

## Status

- Evidence class: `runtime-probed` + `source-verified`
- Outcome: **the comparison correctly reports a p95 breach; `--profile` would
  exit 1; no public breach surface exists.**
