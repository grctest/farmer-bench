# Stage 4 — Discharge

Gate: `debtDischarge` clears eligible debt once and the ledger balances. Verdict:
**PARTIAL** (arithmetic live inside recovery; no state/ledger discharge ever posts — FSA-02/FSA-03).

| Element | Evidence (source-verified) |
|---|---|
| Public tool + schema | None executing; discharged/remaining figures only in `get_insolvency_status` advisory payload |
| Registration / availability | As Stage 3 |
| Handler | `debtDischarge(owed, recovered)` (`fsa.ts:203`): `discharged = min(owed, recovered)`, `remaining = owed − discharged` — i.e. `dischargedCents` is the portion of debt *covered by seized assets*, and `remainingCents` is the debt left after seizure |
| Engine mutation | `insolvencyRecovery` walks asset classes applying `debtDischarge` to running debt (`fsa.ts:249`); recoveries above total debt are silently dropped from `recoveredCents` (capped by construction) |
| Scheduler / Night caller | None; same advisory/harness callers as Stage 3 |
| Persisted state / invariants | Debt in `finance.debtCents`/term loans is **never cleared** by settlement code — no writer sets debt to `remainingDebtCents` on the terminal path (grep: writers are borrow/repay/sync only) |
| Observation | `dischargedCents`/`remainingDebtCents` in status payload — labels inverted vs intuition: the forgiven remainder is `remainingDebtCents`, not `dischargedCents` (FSA-03) |
| Ledger / NAV | No discharge posting exists; harness payout entries (Stage 3) are unposted. `assertStateInvariants`/`assertLedgerBalanced` hold trivially because nothing posts |
| Exact symbols | `debtDischarge`, `insolvencyRecovery`, `postLedgerEntry` (not used on this path) |

**Reality:** "clears eligible debt once" is unenforceable as stated — there is no once,
because there is no posting and no debt mutation; replay safety comes from the
settlement living outside state entirely (see also Stage 5).
