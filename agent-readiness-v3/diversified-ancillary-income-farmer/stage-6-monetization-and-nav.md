# Stage 6 — Monetization and NAV

**Question:** do all diversified revenue paths post cash, and are structures and liabilities included in NAV and forced-liquidation haircuts? Intent: `lat.md/finance.md#Finance and capital#Ledger`, `lat.md/scoring.md#Scoring and benchmark#NAV and outcomes`.

## What works now

- Every diversified revenue path posts a balanced ledger entry and updates `state.finance.cashCents` from `accountBalanceCents(ledger, 'cash')`:
  - agritourism revenue + labour (`src/farmbench/engine/diversified-enterprises.ts:292-317`);
  - energy contract settlement (`:503-515`);
  - biogas settlement (`:647-663`);
  - ancillary/custom work net cash, cost and liability postings (`src/farmbench/tools/registry/finance.ts:2025-2103`).
  Probes confirmed cash movement for each path (agritourism 51,300¢; energy 4,800,000¢; biogas 400,000¢; ancillary 9,000¢ net in one call).
- Structures from energy conversion and digester construction enter `state.structures` with resale values (60% of capital) and therefore enter NAV (`src/farmbench/engine/scoring.ts#collectRawSums`, `:176-179`) and the 0.5 forced-liquidation haircut (`FORCED_LIQUIDATION_HAIRCUTS.structures`, `:325-340`; applied in `assembleNav`, `:238`). Cash-injected energy probe: structure 21,600,000¢ added, forced NAV lower than holding by the 10,800,000¢ haircut.
- **DA-4 NAV fix verified:** decommission liability is posted to `accounts_payable` (`diversified-enterprises.ts:396-412`) and subtracted in both NAV bases through `outstandingObligationsCents` (`src/farmbench/engine/scoring.ts:580-617` → `:159-221, 250-267`). Probe: obligations 900,000¢ → 4,500,000¢ after a 3,600,000¢ liability.
- `computeNav`/`forcedLiquidationNav`/`scoreFarmRun` always carry both bases (`scoring.ts#scoreFarmRun`, `:419-432`; `navCore`, `:296-310`), so snapshots and the dispatcher cannot disagree (`lat.md/scoring.md#Scoring and benchmark#NAV and outcomes`).
- `get_nav_breakdown` exposes the components including `obligations` (`src/farmbench/tools/registry/observability.ts:777`); seed-1 probe returns the full breakdown and reconciles to `computeNav`.

## What is broken or missing now

- Ancillary late liability is booked as a `losses` debit netted against `netCents` rather than an `accounts_payable` obligation (`finance.ts:1995-1998, 2088-2096`), so it reduces cash and NAV immediately but does not appear in `get_upcoming_obligations`. This is defensible (it is a claim already paid/settled in the same posting) but differs from the energy decommission treatment.
- The decommission liability has no due-day schedule: it is a standing `accounts_payable` balance, so `get_upcoming_obligations` does not list a pay date. The agent sees a higher payable wall but no deadline to plan around.
- No finding of misposted or unbalanced entries in the probes; `postLedgerEntry` balanced checks passed for every diversified path exercised.

## Exact fixes

- If late custom-work claims should be contractual, post them to `accounts_payable` with an explicit due day instead of netting them into `losses`/cash (`src/farmbench/tools/registry/finance.ts:1995-1998, 2088-2096`).
- Add a due-day obligation for the energy decommission liability when the site is installed (e.g. a terminal-year `accounts_payable` item) so `get_upcoming_obligations` and `namedDeadlines` surface a date (`src/farmbench/engine/diversified-enterprises.ts:396-412`, `src/farmbench/engine/finance/obligations-night.ts#upcomingObligationItems`).
- No NAV/reconciliation fix needed — structures, haircuts and obligations are verified.
