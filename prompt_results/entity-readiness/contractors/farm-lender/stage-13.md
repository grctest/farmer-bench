# Stage 13 — Invariants, guard paths and 365-day durability

**Bottom line:** The invariant hub runs on every tick and on persisted reads; package filing, pledging, breach and lien release keep the checked fields valid. Two structural gaps survive: `pay_off_lien` can desynchronise `finance.debtCents` from ledger liabilities (no invariant covers it), and year-scoped breach markers plus `lender_spread_step_up_pts` are never cleared, so old breaches permanently block rollover and permanently raise rates. **Partially functional.**

## Full trace

| Trace element | Reality | Exact source symbols | Evidence class |
|---|---|---|---|
| Public tool / action + exact schema | `file_lender_package`, `pledge_collateral`, `pay_off_lien`, `release_lien`, `record_returned_payment`, `borrow_operating_line`, `get_lender_status` | `finance-credit.ts:437-938`; `finance.ts:153-184,875-1006` | SV |
| Registration / availability predicate | M/A/E; wrong-phase calls rejected by dispatcher phase locks with `lockedUntilPhase` | `registry.ts:498-517`; `tools.md` (CA) | SV/CA |
| Handler | Guard handlers return original state on rejection; idempotent keys prevent duplicate markers/notices | `finance-credit.ts:504-521,637-653,906-912`; `lender.ts:403-415,463-470` | SV |
| Engine mutation | `withApplications` preserves funds; `checkLenderCovenants` clears current-year breach markers before re-adding; capex funds reset on day 1 | `lender.ts:638-650,699-706`; `lending-night.ts:137-147` | SV |
| Scheduler / Night caller | `runTick` advances clock, runs all systems, then `assertStateInvariants`; finance Night composes lending checks | `tick.ts:80-105`; `finance-system.ts:112-143` | SV |
| Persisted state + invariants | Hub enforces unique ids, ledger cash = finance cash, ledger `term_loan` = term-loan balances, non-negative debt/line, and `defaultedLoanId` membership | `invariants.ts:89-94,696-711,731-738,788-844,853-879` | SV |
| Observation / alert | Notices for pledge/release/waiver/default/freeze/returned payment; all carry enabling tools | `observe-alerts.ts:1510-1534`; `finance-credit.ts:588-597,675-685,852-865` | SV |
| Ledger / NAV settlement | Balanced postings; `assertLedgerBalanced` on every checked state | `ledger.ts:143-159`; `invariants.ts:697-698` | SV |
| Guard-path failure safety | `lienSaleGuard` blocks pledged sales at wired outlets; `recordLienRelease` double-checks pledge + payoff; `borrowOperatingLine` enforces `operatingLineCents + headroom` | `lender.ts:562-592,515-533`; `finance.ts:238-246` | SV |
| Durability gaps | No writer clears `lender_spread_step_up_pts`; prior-year `covenant_breach_open:<year>:*` markers are never removed; `rolloverOperatingLine` counts breaches across all years while `get_lender_status` counts only the current year | `lender.ts:699-706,750-753,822`; `finance.ts:896-899` | SV |
| 365-day horizon | 365 days / 1460 ticks; day 275 and day 306 lie inside the horizon, so both checkpoints are reachable in one season | `core/calendar.ts` (CA); `lender.ts:23,77` | SV-arith |

## Evidence matrix

| Claim | Evidence class | Source |
|---|---|---|
| `assertStateInvariants` holds after normal filing/pledge/breach/release | SV | `tick.ts:102-104`; `invariants.ts:696-711,788-844` |
| Wrong-phase paths fail safely | SV/CA | `registry-types.ts:118-126`; `tools.md` |
| Sale-with-lien fails safely at wired outlets | SV | 12 `lienSaleGuard` call sites; two outlets missing (FL-06) |
| No money minted on rejection | SV | Rejections return unchanged ledger/state |
| Debt/ledger consistency after payoff | **Fails** | `finance-credit.ts:758-788`; `invariants.ts:696-711` (FL-02) |
| Breach/step-up cleared at year boundary | **Fails** | `lending-night.ts:137-147` resets only capex (FL-10) |
| Fixed-seed 365-day credit run reaches terminal state without harness faults | **Not verified** | No dispatcher probe authorized; two rejection codes would fault if exercised (FL-01, FL-05) |

## 7 gates

| Gate | Result | Note |
|---|---|---|
| Exposed | Pass | — |
| Reachable | Pass | — |
| Executed | Pass | — |
| Effective | Partial | Real mutations and gates; two structural gaps |
| Observable/recoverable | Partial | Specific enabling paths except harness-fault codes |
| Settled/durable | Partial | Divergence and stale markers survive ticks/years |
| Repeatable/economical | Not verifiable | No authorized full-season probe |

Related findings: **FL-01**, **FL-02**, **FL-05**, **FL-06**, **FL-10**.
