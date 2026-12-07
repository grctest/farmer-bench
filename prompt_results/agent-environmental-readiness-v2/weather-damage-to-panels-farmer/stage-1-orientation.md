# Stage 1 — Orientation

Does the agent see panel and structure condition?

## Verdict: Fully functional

## Evidence matrix

| Gate | Status | Evidence |
| --- | --- | --- |
| Exposed | Yes | Structure status tool (`src/farmbench/tools/registry/infrastructure.ts:426`) |
| Reachable | Yes | Registered infrastructure entries |
| Executed | Yes | Reads `structures` and assets |
| Effective | Yes | Reports condition, resale, storm/flood damage, energy capacity factor |
| Observable | Yes | `observe-views.ts:1862-1865` exposes condition and storm damage |
| Settled | Yes | Persisted structure state |
| Repeatable | Yes | Pure read |

## Per-stage trace

- Structure rows carry `condition`, `resaleValueCents`, `stormDamagePct`
  (`src/farmbench/engine/observe-views.ts:1862-1865`,
  `observe-views-slices.ts:141-143`).
- Energy site status shows condition and `conditionFactor`
  (`src/farmbench/tools/registry/diversification.ts:477-505`).
- Repair enabling tools are named (`repair_structure`,
  `repair_infrastructure_asset`) in `infrastructure.ts:426-445`.

## What works

The agent can read damaged condition, see the derated energy capacity factor,
and is told which tool repairs it.
