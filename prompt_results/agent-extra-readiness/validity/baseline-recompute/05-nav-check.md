# 05 — NAV check

**Stage question:** is the recomputed NAV compared to the supplied NAV, with mismatch detected?

## Code path

- **Operator baseline NAV**: exact cents comparison inside the same branch as the hash at `src/farmbench/validity/baselines.ts:265-272` (`measured.navCents !== baseline.navCents`). No tolerance.
- **Heuristic (survivalist) NAV**: `recomputeHeuristicNavs` (lines 294-333) recomputes a fresh NAV, compares the supplied claim with `Math.abs(supplied - measured) > HEURISTIC_NAV_TOLERANCE_CENTS` (line 324, tolerance `1`, line 104), records a `heuristic mismatch (supplied nav=…; recomputed nav=…)` failure, and otherwise stores the **measured** value in `verifiedNav` (line 330).
- Beatability is then decided only from verified numbers: `evaluateBaselineReleaseGate` gets `survivalistNavBySeed: verifiedNav` (lines 281-284) and requires `heuristicNav > baseline.navCents` (line 226).
- Failure to recompute fails closed: `recomputeSurvivalistNav: null` pushes `${seed}: heuristic recompute unavailable` (lines 308-311), a non-finite/nulg result does the same (316-319).

## Probes (`--seed 1`, `days: 5`, `null` driver)

| Supplied | Observed |
|---|---|
| matches recompute, heuristic = `baseline + 100` | `pass: true` |
| supplied operator NAV `+1` cent | `pass: false`; `evidence mismatch (supplied nav=22052087 …; recomputed nav=22052086 …)` |
| supplied heuristic `999_999_999` (recompute returns `1`) | `pass: false`; `1 heuristic mismatch (supplied nav=999999999c; recomputed nav=1c)` and `null:1 missing heuristic` |
| `recomputeSurvivalistNav: null` | `pass: false`; `1: heuristic recompute unavailable` |
| artifact measured at `days: 5`, gate run at `days: 4` | `pass: false`; `evidence mismatch` (recomputed synthetic NAV differs) |

`runtime-probed`. The `verifiedNav` value that decides beatability is the measured one, so a favourable supplied heuristic cannot inflate a pass.

## Edge cases

- The ±1 cent tolerance lets a claim off by one cent pass silently; the *comparison* then uses the measured value, so no profit is manufactured, but the tolerance is undocumented in `lat.md`.
- A supplied seed with no matching baseline row is still recomputed by segment (lines 307-331) but can never influence the verdict; wasted full-year work.
- Because the gate always uses `days = options.days ?? 365` and the callers never pass the artifact's own horizon, a non-365 artifact is compared at 365 and fails as a "mismatch" rather than a "wrong horizon" (`src/farmbench/validity/publish-gate.ts:107`, `scripts/validity-gates.ts:662`).

## Verdict for this stage

- **Works:** NAV recomputation is real, exact for operator baselines, tolerant-but-truth-using for the heuristic, and fail-closed when the recompute is disabled.
- **Broken / missing:** horizon claim ignored by callers; tolerance undocumented; unverifiable-seed work; and the committed operator NAV no longer matches the engine (`12_083_605` committed vs `4_249_496` measured at 365 days).
- **Fix:** thread the parsed `days` into `evaluateRecomputedBaselineReleaseGate` and reject a mismatched horizon explicitly; document the 1-cent tolerance; recompute only seeds referenced by at least one baseline row; re-pin the stale committed NAV.

