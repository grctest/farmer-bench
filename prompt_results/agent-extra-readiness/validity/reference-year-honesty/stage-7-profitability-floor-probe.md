# Stage 7 — Profitability-floor probe and publication surface

## Documented intent

`lat.md/validity-evidence.md#Baselines`: the reference is "evidence, not a profitability guarantee"; `scripts/check-reference-year.ts` "does not yet enforce a profitability floor because the shipped economics do not clear one on all fixed seeds". `README.md` says the shipped scripted driver "is not reliably profitable across fixed seeds". The prompt asks to confirm the deliberate absence of a floor and that publication is a script, not a public tool.

## Probe results

Committed artifact (and the `--seed 1` recompute) show every seed unprofitable:

| seed | outcome | profitCents | profitable | harvestedCropLots |
|---|---|---|---|---|
| 1 | completed | −5,634,594 | false | 1 |
| 2 | completed | −5,100,325 | false | 1 |
| 3 | completed | −4,928,778 | false | 1 |

Baseline check output: `Reference year verified (3 seeds, 1 fields).` EXIT=0. `scripts/reference-year.ts` printed `0/3 profitable`. No branch in `check-reference-year.ts` asserts `profitCents >= 0`, `> 0` or `profitable === true`. **Confirmed: no profitability floor, by design.**

**Publication is a script.** Probe of `scripts/release.ts#runReleaseWorkflow` with an injected command runner recorded 9 commands and returned `{ ok: true, includesReferenceCheck: false, includesValidityGates: false }`:

```
bun scripts/release-check.ts
bun scripts/check-security.ts
bun run types
bun run lint
bun run arch
bun run catalog
bun test tests/golden
bun run farmbench -- --help
bun run farmbench smoke --seed 1
```

`check-reference-year.ts` is reachable only via `bun run reference:check` (operator), and `validity:gates` is evaluated only via `scripts/validity-gates.ts`. Neither is a public tool on the dispatcher/tool registry surface.

## What works

- The absence of a floor is honest and documented; the artifact and recomputation agree on unprofitable values rather than hiding them behind a green `profitable` flag.
- The separate operator-baseline gate `src/farmbench/validity/baselines.ts#evaluateRecomputedBaselineReleaseGate` (called by `scripts/validity-gates.ts:269` under `--baseline`) *does* recompute NAV/hash from committed seeds — there is a working precedent for honest recomputation, just not for this artifact.

## What is broken or missing

- No fixed seed demonstrates a profitable reference year, so "beat the benchmark" cannot be validated from published evidence.
- `scripts/release-check.ts` checks that `validity:gates` exists in `package.json` (line 24) but `runReleaseWorkflow` never executes it; `reference:check` is absent from both the release command list and `REQUIRED_SCRIPTS`.

## How to fix

- First resolve the external-data gap named in the docs (yield and fixed household/rent calibration), then add an explicit published floor in `check-reference-year.ts` and evaluate it as a gating status in `evaluateValidityGates`.
- Wire `reference:check` and `validity:gates --collect [--baseline …]` into `RELEASE_COMMANDS` and require their execution in `release-check.ts`; expose a `farmbench reference-year check` CLI command returning structured JSON for agent observability.
- Do not invent arbitrary constants for a floor; keep it documented as external-data work until calibration supports it.
