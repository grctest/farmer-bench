# 07 — Outcome: is the season ranked on realized value?

## Contract (lat.md)

`lat.md/scoring.md`: `scoreFarmRun` scores opening against terminal on the
policy-selected basis and returns both bases; `RANKABLE_OUTCOMES` lists the
eligible outcomes (`completed`, `bankrupt`); leaderboards/medians read the
forced-liquidation NAV for the published ranking.

## What the code does

- `scoreFarmRun` (`src/farmbench/engine/scoring.ts:1408`) resolves
  `resolvedOutcome = bankrupt ? 'bankrupt' : (outcome ?? 'completed')`.
- `terminalBasis = resolvedOutcome === 'completed' ? terminalHolding :
  terminalForced`; `profitCents = terminal.total - opening.total`. So a clean
  run ranks on the **holding mark**; a bankrupt run ranks on the **forced
  mark**.
- `RANKABLE_OUTCOMES` (`src/farmbench/runner/rankability.ts:22`) is
  `Set(['completed','bankrupt'])`; `shouldExcludeFromRanking` excludes
  anything else and any failure class.
- Both outcomes are reachable: `completed` is the 365-day default; `bankrupt`
  is triggered by `bankruptcyReason` states (loan default, payment failure
  cascade, 3 insolvent days, persistent negative cash).
- `get_season_manifest` (`tools/registry/foundation.ts:1143`) exposes
  rankability counts; `isRankable` is shared by cards, manifests and gates.
- `leastLossRanking` (`rankability.ts`) orders rankable attempts by
  `navCents` (the terminal score).

## Evidence class

`source-verified` (full chain: `scoreFarmRun` → attempt manifest `navCents`,
`navBasis`, `excludedFromRanking`; `RANKABLE_OUTCOMES` → `isRankable` →
`leastLossRanking`). `runtime-probed`: `RANKABLE_OUTCOMES` reads
`['completed','bankrupt']`.

## Status

- Evidence class: `source-verified` + `runtime-probed`
- The outcome/rankability machine works and is reachable.
- **Finding (HIGH, F2):** the season is ranked on a terminal *mark*, not on
  realized sale value. For a clean run that is the holding mark; for a bankrupt
  run it is the forced-liquidation mark, whose haircuts are not connected to
  actual sale quotes. Only an agent that physically liquidates everything to
  cash before day 365 is ranked on realized value. This is the central
  book-to-realized disconnect in the lens.
