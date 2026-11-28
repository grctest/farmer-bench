# 07 — Comparability with standard

**Docs:** `lat.md/architecture.md#Rulesets and comparability`. **Source:** `engine/run-config.ts:98,169`, `engine/tick.ts:80`. Evidence `S` (contract only; not runtime-probed end-to-end).

## Attempts

| Lever | Observed behaviour | Class |
| --- | --- | --- |
| Same seed under `standard` vs a no-realism build | config fixes standard at `{cellM:10, zones:false, grid:false, detail:'herd'}`; realism code is inert unless opted in | source-guarded |
| Unknown ruleset rejected | runtime-probed (`R`) | guarded |
| No mixed-ruleset leaderboard | ruleset is part of config; scoring is single-authority | guarded |

## Verdict

**NOT RUNTIME-VERIFIED**: an end-to-end two-build hash identity run was not executed (no `bun`). Source configuration makes the standard path identical regardless of realism modules' presence; no path found that activates zones/grid/individual detail under `standard`.
