# Stage 1 — Orientation (liquidity-manager farmer)

**Frame:** seed 1 (not probed) · rulesetId `standard` · opening scenario: default/base (not probed) · horizon 365 days (1460 ticks). **Verdict: Fully functional by source.**

Payable wall, holding NAV, debt, cash, rating, borrowing base, covenants and enabling tools are visible through read tools; both NAV bases are exposed.

## Evidence matrix

| Item | Current source | Evidence class |
|---|---|---|
| `get_upcoming_obligations` (`*`) | `finance.ts:805` | source-verified |
| `get_nav_breakdown` (`*`) | `observability.ts:1257` | source-verified |
| `get_financial_report` (`*`) | `observe.ts:602` | source-verified |
| `get_credit_status` / `get_lender_status` (`*`) | `finance.ts:924` / `:1029` | source-verified |
| `get_profit_levers` (`*`) | `profit-levers.ts` | source-verified |

## Complete trace

- **Public tool/action & schema:** six `phase:'*'` read tools, single-registered.
- **Registration & availability:** owners above; no phase lock.
- **Handler:** read-only; credit/lender status use state-derived values by default (what-if residuals in stages 3/5).
- **Engine mutation:** none.
- **Scheduler/Night caller:** n/a for reads.
- **Persisted state/invariants:** `computeNav` and obligations persist.
- **Observation/alert:** `buildObservation` surfaces payable/deadline alerts.
- **Ledger/NAV settlement:** none.
- **Exact source symbols:** `finance.ts#financeToolEntries`, `observability.ts#get_nav_breakdown`, `scoring.ts#computeNav`.

**No finding.** Both NAV bases and the payable wall are observable.
