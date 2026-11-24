# Stage 7 — Profit (spray ticket, v4)

The reference year is no longer uniformly loss-making, but no profit lever rewards ticket perfection.

**Evidence.** `docs/reference/scripted-year-baseline.json`: seed 1 opening 21,134,000c → terminal 20,655,165c, profit **−478,835c** (`profitable:false`); seeds 2/3 **+945,707c** and **+1,469,650c** (`profitable:true`). `scripts/check-reference-year.ts` enforces agreement between published flags and recomputed profit, so the profitability floor is enforced (F-11 PARTIAL — the v3 "no profitable seed / −5,634,594c" claim is obsolete).

**Still open.** No `get_profit_levers` entry, NAV bucket or ledger credit keys off ticket completeness, read-back, drift multiplier or stop discipline. A complete ticket changes complaint odds and stop-breach charges, but there is no published comparison proving a ticketed year outscores an unticketed one. `lat.md/validity-evidence.md` still defers a higher calibrated floor to external data; no arbitrary ticket premium should be invented locally.
