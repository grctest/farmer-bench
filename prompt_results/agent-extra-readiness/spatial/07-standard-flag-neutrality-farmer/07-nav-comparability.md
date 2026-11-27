# Stage 7 — NAV comparability

Equal NAV cannot reveal standard-flag hash drift: scoring returns money and outcome only, and the run result omits any ruleset/spatial fingerprint, so two non-comparable standard runs look identical on the scoreboard.

## What scoring actually returns

- `scoreFarmRun` (`src/farmbench/engine/scoring.ts:596-631`) computes opening/terminal NAV, `profitCents`, `profitable`, `outcome`, and dual bases, then returns `FarmScoreBreakdown` (`:558-569`). There is no `stateHash`, `rulesetId`, `spatial` or `profileIds` field. `SCORING_POLICY_HASH` (`:546-556`) versions the *policy*, not the run's declared config, so it cannot distinguish the two arms.
- `navSnapshot`/`snapshot` (`src/farmbench/engine/facade.ts:299-324`) do carry `stateHash` alongside `navCents`, so the engine layer *can* observe the drift; the loss happens when results are published.
- `runDispatcherNoopYears` returns only `seed`, `steps`, `finalHash`, `navCents` and optional provenance (`src/farmbench/runner/dispatcher-scripted.ts:25-32,103-114`), so even the CLI evidence does not say "standard, cellM 10, zones off".

## `--seed 1` probe results

- `scoreFarmRun(implicit.opening, implicit.terminal)` → `{nav: 21175513, profit: -5410487, outcome: 'completed'}`.
- `scoreFarmRun(explicit.opening, explicit.terminal)` → **identical** `{nav: 21175513, profit: -5410487, outcome: 'completed'}`.
- Terminal snapshots: implicit `718082a3…`, explicit `1d73c3fa…` — `navEqual: true`, `hashEqual: false`.

This is exactly the "different standard hashes with identical NAV" seam first noted in `lat.md/testing-readiness.md#Stress horizons and comparability` and confirmed earlier for publication gates. `lat.md/scoring.md#NAV and outcomes` says scores carry both bases so snapshots cannot disagree; base parity does not imply run-identity parity.

## What works / what is broken

- Works: NAV, bases, profit and outcome are deterministic and equal in both arms; bankruptcy/outcome selection is unaffected by flags.
- Broken: a leaderboard or validity gate that keys on NAV/outcome cannot detect the hash drift, so equal-NAV runs with different state identity can be ranked as comparable. The agent's own "hash neutrality is the whole edge" strategy is unobservable through score output.
- Fix: add `stateHash`, `rulesetId` and a canonical spatial fingerprint to `FarmScoreBreakdown` (populated from `snapshot(run)` and `run.state.runConfig`), and make rankability reject runs whose NAV matches but whose standard-flag fingerprint differs (`src/farmbench/runner/rankability.ts#isRankable`). Update `lat.md/scoring.md#NAV and outcomes` to state that equal NAV is necessary but not sufficient for comparability.
