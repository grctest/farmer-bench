# Profitable flags — lens-seed reconciler

审计路径 1: each lens's recorded `profitable` flag must match a recomputed season on that seed.

## Intent (lat.md)

`lat.md/scoring.md#NAV and outcomes` defines profit as terminal minus opening NAV, `profitable = profitCents > 0`. `lat.md/validity.md#Publication gates` requires published flags to be verified rather than asserted. `lat.md/validity-evidence.md#Counterfactual lens harness` now states that no published seed is profitable.

## Current source / artifact

- **committed-artifact** — `docs/reference/scripted-year-baseline.json`, `attempts` array:
  - seed `1`: `profitCents −20,105,289`, `profitable: false`, `finalHash 6049230f…`
  - seed `2`: `profitCents −26,548,381`, `profitable: false`
  - seed `3`: `profitCents −13,077,812`, `profitable: false`
- `src/farmbench/engine/scoring.ts:997-1003` — `profitCents = terminal.total - opening.total`, `profitable = profitCents > 0`. Every negative profit correctly yields `false`.
- `scripts/check-reference-year.ts` — `PUBLISHED_PROFITABILITY_FLOOR_CENTS = 1`; the check verifies flags bidirectionally against recomputed profit rather than requiring every seed to clear the floor.
- `src/farmbench/runner/scenario-library.ts:748-756` — `lensSeedProfitable` recomputes `runScriptedFarmYears(seed,1,'dispatcher',...)` and returns `profitCents > 0`; all three resolve false.

## Observed state / rejection codes / score effect

- **committed-artifact:** all three flags are `false` and agree with their negative `profitCents` under the scoring definition. No flag contradicts its score components.
- **source-verified:** the prior doc claim "seed 3 profitable (+1,315,119 cents)" is gone from all audited docs; no code path forces a profitable flag.
- **runtime-probed:** full season replay unavailable (transitive `bun:` imports; no Bun binary). Flags are artifact-parsed + source-verified, not runtime-probed.
- Rejection codes: none; a false flag is the expected, successful outcome here.

## Verdict

**RECONCILED / PASS.** Artifact flags are internally consistent with `scoreFarmRun` and with the corrected docs. No finding on this path.

## Fix (proposal only)

None required. If a future artifact regeneration occurs, keep the bidirectional flag check in `scripts/check-reference-year.ts` and do not hand-edit `profitable` flags.

**Evidence:** committed-artifact + source-verified.
