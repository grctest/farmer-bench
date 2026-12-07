# Stages 7–8: outcome and evidence

## Stage 7 — Outcome (`scoreFarmRun`, `RANKABLE_OUTCOMES`)

**Verdict: functional.**

- `scoreFarmRun` (`scoring.ts:1028-1104`) always returns both bases, resolves `bankrupt` authoritatively (`:1036-1037`), selects holding for `completed` and forced otherwise (`:1058-1059`), and computes `profitCents = terminal.total − opening.total` (`:1085`). It is not a cosmetic label: the terminal basis is what the payout and leaderboard read.
- `RANKABLE_OUTCOMES = new Set(['completed','bankrupt'])` (`runner/rankability.ts:12`), used by `shouldExcludeFromRanking`/`isRankable` (`:71-90`) and `leastLossRanking` (`:119-136`). Both outcomes are reachable in principle: `completed` at horizon, `bankrupt` via `isBankrupt` when NAV/cash fail (`scoring.ts:786-788`). Ranking therefore depends on NAV, which includes assets and liabilities.

Caveat: `scoreFarmRun.profitCents` uses the *holding* mark for a completed run, while season medians are documented to read the *forced* NAV (`lat.md/scoring.md:41`). Both bases are retained, but profit and leaderboard basis can differ.

## Stage 8 — Settlement and evidence

**Verdict: not verifiable at runtime.**

- Forced haircuts reach a real payout through `terminalSettlementPayout` on the forced basis only (`season/attempt.ts:155-187`), and post `cash`/`capital_gains` (`:171-181`).
- Whether that payout agrees with what sales would actually realize is not established: haircuts are policy constants, while sale outlets price from market/resale values.
- A fixed-seed 365-day run is **not re-probed**; no runtime evidence is claimed.
