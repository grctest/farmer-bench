# Stage 2 — Scoring run

From a fixed-seed season, are NAV and outcomes produced by the authoritative scoring function?

## Trace

- `scoreFarmRun` (`src/farmbench/engine/scoring.ts:1028-1104`) is the single scoring authority. It computes holding and forced-liquidation breakdowns for opening and terminal, resolves the outcome (bankruptcy is authoritative over a caller-supplied `completed`), selects the terminal basis by outcome, and returns both bases plus profit/profitable.
- `forcedLiquidationBreakdown` applies `FORCED_LIQUIDATION_HAIRCUTS` (`scoring.ts:1107-1113`).
- `src/farmbench/engine/state/nav.ts:53` calls `scoreFarmRun` for persisted scores.

## Assessment

The scoring run is authoritative and does not read `SCORING_POLICY_HASH` to compute NAV; the hash is derived from the same constants, so identity tracks the rules as long as the constants are the source. A haircut change changes both NAV and the hash.

## Gate

Executed and effective. Evidence class: source-verified.
