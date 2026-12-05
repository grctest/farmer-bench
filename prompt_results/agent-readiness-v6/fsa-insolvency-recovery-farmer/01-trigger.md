# Stage 1 — Trigger

Gate: insolvency reached through documented cash/payable conditions, never a caller
claim. Verdict: **PARTIAL** (four real Night/ledger triggers; no agent tool elects or
triggers settlement — settlement reachability is FSA-01).

| Element | Evidence (source-verified) |
|---|---|
| Public tool + schema | No trigger tool. Read side: `get_insolvency_status` (`tools/registry/finance.ts:1495`, readOnly, phase `*`) publishes `reason`, `insolvent`, NAV |
| Registration / availability | Registry-visible read; mutating tools become `BANKRUPT`-blocked once a reason exists (Stage 5) |
| Handler | `bankruptcyReason(state)` (`scoring.ts:1521`) — first match wins: `loan_default` (`defaultedLoanId`), `payment_failure_cascade` (`mandatoryPaymentFailure`), `insolvent` (`insolventDays >= 3`), `persistent_negative_cash` (cash < −200,000¢, debt ≥ operating line, ≥5 days) |
| Engine mutation | Counters/failures set at Night: `covenantsNight` (`finance/lending-night.ts:182`) finalizes `mandatoryPaymentFailure` (only if cash < −200k and credit exhausted) and increments `negativeCashDays`/`insolventDays` (NAV < 0); loan default set in `serviceDueTermLoans` (`finance.ts:634`) / lender rollover; candidates originate in lease-rent/property-tax Nights (`obligations-night.ts:351,:546`) |
| Scheduler / Night caller | Finance Night composer (`finance-system.ts`) — `covenantsNight` is a Night pass; dispatcher/phase-advance also consult `isBankrupt` to stop play |
| Persisted state / invariants | `finance.defaultedLoanId / mandatoryPaymentFailure / insolventDays / negativeCashDays`; invariants validate counters (`state/invariants.ts:1440`) |
| Observation | `get_insolvency_status`; `forcedWindowDeadline` (`scoring.ts:1563`) flags the window one day early with `enablingTool:'sell_spot'` |
| Ledger / NAV | Uncovered shortfalls book once/year via `postUncoveredObligation` (`obligations-night.ts:288`); NAV<0 counting uses `computeNav` each Night |
| Exact symbols | `bankruptcyReason`, `isBankrupt` (`scoring.ts:791`), `covenantsNight`, `serviceDueTermLoans` |

**Reality:** an agent can genuinely drive to insolvency (starve cash below −200k¢ with
credit exhausted, default a term loan, or hold negative NAV 3 Nights) — no caller
assertion can declare it. But nothing the agent *calls* triggers terminal settlement;
the condition merely freezes play and switches the score basis. Exact trigger day for
seed 7 is not probed (operator constraint).
