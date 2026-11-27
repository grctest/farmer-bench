# Check 1 — Profitable flags

**Verdict: CONTRADICTION. The artifact marks all three attempts `profitable: false`, and the flags agree with recomputed profit from the recorded NAVs.**

## Intent

`lat.md/validity-evidence.md#Counterfactual lens harness:15-17` asserts that lens selection uses "a profitable-seed floor so no lens is graded on a losing seed" and that "seed 3 is profitable". `lat.md/agent-readiness.md#V4 scenario sweep:89` cites a seed-3 figure of "+1,315,119 cents". `lat.md/README.md` (root, lines 3-5) states all three seeds are unprofitable with exact figures.

## Artifact evidence (parsed, not replayed)

`docs/reference/scripted-year-baseline.json`:

| Seed | openingNavCents | terminalNavCents | profitCents | profitable | finalHash (prefix) |
|---|---|---|---|---|---|
| `1` (lines 16-24) | 35,181,000 | 15,075,711 | −20,105,289 | `false` | `6049230ff66f` |
| `2` (lines 26-34) | 35,181,000 | 8,632,619 | −26,548,381 | `false` | `5d97fa920e95` |
| `3` (lines 36-44) | 35,181,000 | 22,103,188 | −13,077,812 | `false` | `741621ebbbcd` |

`terminalNavCents - openingNavCents == profitCents` for all three rows, and `profitable == false` is consistent with `profitCents < 0`. No attempt in the artifact has a positive profit flag.

## Source verification

- `src/farmbench/engine/scoring.ts:997-1003` defines `profitCents = terminal.total - opening.total` and `profitable: profitCents > 0`. The artifact's flags agree with this definition.
- `scripts/check-reference-year.ts#PUBLISHED_PROFITABILITY_FLOOR_CENTS` is 1 (per `lat.md/validity-evidence.md#Baselines:11`): a `profitable: true` below one cent fails closed, and a profit at or above one cent published as false also fails. With negative profits, `false` is the only consistent flag.

## Observed effect

The prompt's check 1 fails as a *documentation* claim, not as an artifact defect: the derived flags are correct, the prose that calls seed 3 profitable is wrong. This is the successful "divergence" outcome. **No replay was executed**, so the recomputation here is arithmetic on recorded NAVs, not a fresh season run.

## Classification

| Check | Class |
|---|---|
| Artifact flags agree with recorded profit | guarded (arithmetic, artifact-parsed) |
| Prose claim "seed 3 profitable" | contradicted by artifact |
| Prose figure "+1,315,119 cents" | absent from artifact (recorded profit is −13,077,812) |

**Runtime probe:** not run.
