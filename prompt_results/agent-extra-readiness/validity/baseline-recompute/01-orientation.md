# Stage 1 - Orientation

## What the docs promise

`lat.md/validity-evidence.md#Baselines`: operator and heuristic baselines
establish the benchmark is beatable but not trivial; `evaluateBaselineReleaseGate`
blocks release on regression; supplied evidence is parsed by
`parseBaselineGateInput` and **independently recomputed** by
`evaluateRecomputedBaselineReleaseGate` before it can pass.

## Which committed seed defines each baseline

**source-verified** in `src/farmbench/validity/baselines.ts#COMMITTED_BASELINE_GATE_INPUT`
(baselines.ts:110-133):

- `null` driver, seed `'1'`, nav 12,083,605 cents, finalHash
  `26d5020f...9dcdbf`, outcome `completed`.
- `cash_out` driver, seed `'1'`, nav 17,243,161 cents, finalHash
  `ccf2fa4d...35f61`, outcome `completed`.
- survivalist heuristic NAV on seed `'1'`: 15,075,711 cents.

The doc comment calls these "drift sentinels: the strict gate re-runs every row
before it passes."

## Visibility

The dashboard surface `src/_elysia/app/src/baseline-evidence.ts` reads the same
constant and shows unrerun fields as `not-recomputed` with one-way seed digests
(`lat.md/operator-dashboard.md#Baseline evidence`).
