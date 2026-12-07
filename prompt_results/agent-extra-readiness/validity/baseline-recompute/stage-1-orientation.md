# Stage 1 — Orientation

Does the agent see which committed seed defines each baseline?

## Design intent

`lat.md/validity-evidence.md#Baselines` says baselines are parsed by `parseBaselineGateInput` and independently recomputed by `evaluateRecomputedBaselineReleaseGate` before they can pass, and that `docs/reference/scripted-year-baseline.json` records three fixed seeds (`lat.md/validity-evidence.md:7-11`).

## Trace

- `COMMITTED_BASELINE_GATE_INPUT` pins seed `'1'` for the `null` and `cash_out` operator baselines and for the survivalist heuristic NAV (`src/farmbench/validity/baselines.ts:110-133`).
- The release command passes the literal `--baseline committed`, which selects that in-code input (`scripts/validity-gates.ts:614-628`).
- The agent-facing observation (`src/farmbench/engine/observe.ts:2931`) does not expose baseline seeds. Baselines are an operator/release artifact, not an in-season tool.

## Gate

Exposed: yes for the operator/release path; not agent-facing (by design).
Evidence class: source-verified.
