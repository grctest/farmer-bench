# Stage 1 - Orientation

Does the agent see which committed seed defines each baseline?

## Documented contract

`lat.md/validity-evidence.md#Baselines`: operator and heuristic baselines establish that the benchmark is beatable but not trivial; `runOperatorBaselines` runs baseline operators, `heuristicBeatsBaseline` checks beatability, `compareBaselines` compares runs and `evaluateBaselineReleaseGate` blocks release on regression. Supplied evidence is parsed by `parseBaselineGateInput` and independently recomputed by `evaluateRecomputedBaselineReleaseGate` before it can pass.

## What the source says

- `COMMITTED_BASELINE_GATE_INPUT` (`src/farmbench/validity/baselines.ts:110-133`) is the committed evidence: two operator baselines on seed `'1'` (`null`: 12,083,605c; `cash_out`: 17,243,161c) plus `survivalistNavBySeed: { '1': 15,075,711 }`.
- `scripts/validity-gates.ts:620-628` reads `--baseline <file>|committed` and calls the recomputed gate; `scripts/release.ts:144-149` passes `--baseline committed`.
- `docs/reference/committed-baselines.json` does **not** exist in the repository; the committed values live only as the literal constant.

## What works

- The committed seed, driver ids and NAV/hash values are explicit and typed (`OperatorBaseline`, `:9-15`), so an agent can read exactly what is claimed.
- The doc points at the recomputation rather than the raw values.

## What is broken or missing for an agent

1. **No artifact to inspect.** The documented "committed baseline" is a code constant, and the emitter script that would write `docs/reference/committed-baselines.json` (`scripts/baseline-emit.ts:15-21`) is not wired into `package.json`, so no artifact exists.
2. **No public surface.** `baselines.ts` helpers are partly exported through `ops-validity` (`src/farmbench/public/ops-validity.ts:13-16`) but `farmbench --help` has no baseline command (`src/farmbench/cli.ts:20-67`); only `scripts/baseline-emit.ts` and `scripts/validity-gates.ts` use them.
3. **The committed survivalist NAV is lower than the cash-out baseline** (15,075,711 < 17,243,161), which contradicts the stated "heuristic must beat operator baselines" contract (stage 5).

## How to fix

- Wire `scripts/baseline-emit.ts` as `baseline:emit` and commit its artifact, or document the constant as the sole authority.
- Recompute and review the committed survivalist NAV so the beatability contract holds.

## Evidence class

Source-verified. Runtime not re-probed.
