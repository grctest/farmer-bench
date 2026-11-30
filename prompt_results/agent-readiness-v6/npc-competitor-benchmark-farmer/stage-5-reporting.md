# Stage 5 — Reporting

**Verdict:** Partially functional. Relative rank is disclosed beside farm NAV and kept out of the official score, but the live engine and the validity/evidence arena use different return tables, so published standing can diverge from the run state (F109-02).

## Evidence matrix

| Claim | Current symbol / source | Evidence class | Status |
|---|---|---|---|
| Rank beside farm | `src/farmbench/runner/competitors.ts#relativeNavRanking:276` | source-verified | pass |
| Out of official board | `src/farmbench/validity/competitors.ts#relativeNavEvidence:36` (evidence only, no score write) | source-verified | pass |
| Live return table | `src/farmbench/engine/competitor-arena.ts#DAILY_RETURN_BPS:35` (2/3/5) | source-verified | F109-02 |
| Evidence return table | `src/farmbench/runner/competitors.ts#DAILY_RETURN_BPS:85` (1/2/4) | source-verified | F109-02 |

## Complete trace

- **Exposed:** `relativeNavEvidence` and competitor summary disclose rank; no leaderboard write.
- **Reachable:** evidence built from catalog + seed like the run arena.
- **Executed:** live NAV path uses engine table; fairness evidence uses runner table.
- **Effective:** the two tables produce different NAV paths from the same seed/catalog, so evidence standing need not match the live arena.
- **Observable/recoverable:** discriminator (`contractorSource`) disclosed; no hidden-state leak.
- **Settled/durable:** each table's state persists in its own structure.
- **Repeatable/economical:** both deterministic, but not identical.
- **Finding link:** F109-02.

## Renewal (current source)

Renewed 2026-11-30: F109-02 open — engine 2/3/5 vs runner 1/2/4 return tables. Current symbols: `shareArenaCapacity` (live caller at `advanced-systems.ts:2053`), `DAILY_RETURN_BPS` (two tables), `competitorQueueBuForDay`. Historical stage analysis above is retained.
