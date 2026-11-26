# Stage 6 — Payroll analogue: rent settlement and standing in NAV

Persona question: does rent post once to the ledger, settle through cash, and reach `scoreFarmRun`, including landlord standing?

## Evidence matrix

| Claim | Evidence | Class | Result |
|---|---|---|---|
| Fixed rent posts once via balanced ledger | `obligations-night.ts:280-332` (`leaseRentNight`) → `applyEffects` post `rent` debit / `cash` credit on days 1 & 215 | source-verified | Pass |
| Flex/crop-share settle differently through ledger | `lease-engine.ts:986-1154` (`settleDueCropShare`) posts rent/cash and uses `sellSpotLot` for crop-share | source-verified | Pass |
| No double pay / no skipped rent | `payableLeaseInstallmentCents` (`lease-engine.ts:331-341`) gates by structure/termination; `leaseRentNight` runs once per Night; no "paid" flag but day-keyed | source-verified | Partial |
| Rent in NAV / scoring | `scoring.ts:500,567,612,984-1010` audits contracted lease rent inside obligations; excluding it from liabilities avoids double count | source-verified | Pass |
| Landlord standing in NAV | `scoring.ts:366-377` prices only neighbour standing; no counterparty standing bucket | source-verified | **Fail → LAND-02** |
| Unpayable rent call consequence | `obligations-night.ts:297-306` → `finance.mandatoryPaymentFailure` at `lending-night.ts:152-175`; no standing hit | source-verified | Partial → LAND-09 |

## Full trace

- **Public tool/action + exact schema** — `get_upcoming_obligations` aggregates `lease_rent` items (`obligations-night.ts:193`); `get_lease_status` (`leases.ts:1026-1066`) lists `upcomingRent`; `settle_crop_share` (closed schema at `leases.ts:765-800`).
- **Registration/availability predicate** — `finance` tools phase `M/A/E`; Night settlement is system-driven, not tool-driven.
- **Handler** — payment handlers are Night systems, not tool handlers; `leaseRentNight` called at `finance-system.ts:122`; `settlementSweepsNight` at `:137` calls `settleDueCropShare`.
- **Engine mutation** — `applyEffects` posts balanced entries and refreshes cash; `settleDueCropShare` consumes the delivered lot via `sellSpotLot`, then posts the landlord share, and clears `cropshare_*` funds + scheduled item.
- **Scheduler/Night caller** — `finance-system.ts:94-143` fixed Night order; `invariants.ts` revalidates at tick boundary.
- **Persisted state + invariants** — ledger postings, cash, `scheduled`, `programsState.funds`; `assertLedgerBalanced` (`ledger.ts:214`) and the hub's cash-equals-ledger check guard.
- **Observation/alert** — `namedDeadlines` publishes `lease_rent` with enabling tool `get_upcoming_obligations` (`observe-alerts.ts:465-476`); a high-severity `finance` alert fires when payables exceed cash (`lat.md/finance.md:35`).
- **Ledger/NAV settlement** — `postLedgerEntry` (`ledger.ts:132-191`) rejects unbalanced/mismatched postings; NAV reads cash + obligations directly.
- **Exact source symbols** — as in matrix; source-verified.

## Gates

| Gate | Verdict | Note |
|---|---|---|
| Exposed | Pass | Obligation wall visible |
| Reachable | Pass | Day-keyed payments automatic |
| Executed | Pass | Night systems run |
| Effective | **Partial** | Rent cash real; standing absent from NAV |
| Observable+recoverable | Pass | Deadlines and alerts present |
| Settled+durable | Pass | Balanced postings survive ticks |
| Repeatable+economical | **Partial** | Per-day keying repeats yearly; no standing feedback |

**Stage verdict: Partially functional** — rent settlement is the most complete part of the loop; NAV standing feedback is missing.
