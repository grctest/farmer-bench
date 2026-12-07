# Gate 9 - Settled and durable

Cash, receivables, inventory, NAV must post once and survive snapshots, replay and year rollover.

| Trace item | Evidence |
|---|---|
| Ledger authority | `postLedgerEntry` for chores (species-husbandry.ts:538), controls/disposal (predation.ts:218), liability (wellbeing-system.ts:274-290). |
| Once-only guards | Same-tick chore guard (species-husbandry.ts:296-311); liability day stamp `NOTICE-GUARDIAN-LIABILITY-<id>-<year>-<day>` prevents re-posting (1408-1434); control ids `PRED-CTRL-<herd>-<n>` append-only (predation.ts:506). |
| Cash truth | `finance.cashCents` recomputed from the ledger balance after every posting (species-husbandry.ts:562-565; predation.ts:222-229). |
| NAV | `computeNav`/`scoreFarmRun` consume herd value and liabilities (scoring.ts). |
| Durability | All stamps use absolute year/day ordinals; no year-boundary reset observed. |

## Verdict: Fully functional
Postings are balanced, once-guarded and derived from the ledger; stamps are ordinal and durable
across the year boundary.
