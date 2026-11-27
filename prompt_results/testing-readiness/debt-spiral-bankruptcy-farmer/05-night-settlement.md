# Stage 5 — Night settlement

**Verdict: GUARDED.** The fixed subsystem order, once-only interest/penalty postings and NAV-basis handling all held under seed-1 probes. The only caveat is the speed of the payment-failure cascade, not a double-post or NAV leak.

## Intent (docs)

`lat.md/finance.md#Night settlement` and `lat.md/finance-night.md` say Night finance runs fixed ordered subsystems whose order is hash order; penalties/interest post once, not twice; `lat.md/scoring.md#NAV and outcomes` says bankrupt states report the forced-liquidation basis so snapshots cannot leak a holding mark. `lat.md/design-decisions.md#Hash order` explains why the order is frozen.

## Code trace

- `src/farmbench/engine/finance-system.ts:72` `createFinanceSystem` — on `night` only (`:82`), builds one `FinanceNightContext` (`:87`) and runs the exact order (`:95-119`): complaints, financial lifecycles, structures wear, household draw, insurance billing, payroll penalty, insurance settlement, tax audit, lease rent, patronage, theft, grants, inspection lottery, disposal compounding, CRP rental, machinery lease, property tax, upkeep reserve, status notices, interest accrual, settlement sweeps, covenants, consultation/manure/market-rhythm nights.
- `src/farmbench/engine/finance/lending-night.ts:47` `interestAccrualNight` — line interest 800 bps (`:52`), term interest (`:53`), micro interest (`:54`), maturity sweep (`:55`), disbursements (`:56`), overdraft cover from remaining line (`:57-67`). Note disbursements run **after** the maturity sweep (`:55-56`), so a same-night disbursement cannot prevent default.
- `src/farmbench/engine/finance/lending-night.ts:72` `settlementSweepsNight` — prevented planting, non-crop premiums, coop calls/failure, compliance sweeps/audit, MMP, tax underpayment/extension, FSA ARC/PLC, crop share, lease renewal (`:79-94`).
- `src/farmbench/engine/finance/lending-night.ts:99` `covenantsNight` — covenants, rollover, `applyOverdraftDistress`, waste night, `mandatoryPaymentFailure` candidate promotion (`:108-114`), counter updates (`:115-130`), exploit recording (`:132`).
- `src/farmbench/engine/facade.ts:263-267` validates invariants on Night close; `:269-274` freezes the run if bankrupt; `:295-305` `navSnapshot` returns `forced` basis when bankrupt.
- `src/farmbench/engine/scoring.ts:314` `isBankrupt`, `:824` `bankruptcyReason`; `src/farmbench/engine/state/nav.ts:29` `navFor` selects the same basis.

## Observed gates / codes (real seed-1 probe output)

| Probe | Result |
|---|---|
| `accrueInterest` direct vs `interestAccrualNight` through the pipeline on a 5,000,000c line | both → **5,001,096c** (one 1,096c posting) — no double-post |
| `accrueEmergencyMicroInterest` day 5 / day 10 | 500,000c → 500,000c → 540,000c — one 8% charge per 10-day period |
| Night pipeline with a 500,000c micro loan and a 5,000,000c line | line 5,000,000 → 5,001,096c; micro 500,000 → 540,000c only at day 10 |
| Dispatcher terminal probe: borrow 5,000,000c, inject −500,000c cash, advance one Night | Night end `end_phase` → `BANKRUPT / payment_failure_cascade`; `cash −962,347c`, `debt 5,001,096c`, `negativeCashDays 1`, `insolventDays 0`, `navBasis 'forced'` |
| `navSnapshot` on the bankrupt state | `navCents 5,111,331`, `navBasis 'forced'` — holding basis 11,072,173c is **not** leaked |
| Engine `bankruptcyReason` on synthetic counter states | `insolventDays:3` → `'insolvent'`; `cash −300,000`, debt ≥ line, `negativeCashDays:5` → `'persistent_negative_cash'`; 4 days → `null` |
| Clock freeze after bankruptcy | `end_phase` → `BANKRUPT`, ticks 4 → 4 (no advance) |

**No double-posting or negative-NAV leak was observed.** The `mandatoryPaymentFailure` cascade fires after a *single* Night when a lease-rent shortfall candidate exists and the farm is both cash-negative below −200,000c and at the line limit (`finance/lending-night.ts:108-114`). That is a deliberate separate gate, not the 3/5-day insolvency counters, but it means a "miss one payment while maxed out" farm terminates immediately rather than accruing the documented 3 insolvent / 5 negative-cash days first.

## Is the agent told the enabling remedy?

`PROPERTY_TAX_*`, `COVENANT_*`, `OVERDRAFT_DISTRESS` and `CREDIT_DISBURSED` notices are emitted, and the nightly observation shows the previous-day result, but there is no single "why the run ended" tool result: the termination arrives as `BANKRUPT {reason:'payment_failure_cascade'}` from `end_phase`, which reveals the class but not the specific failed installment beyond `mandatoryPaymentFailure` in state (visible only through state/observation reads).

## Cross-relevance (agent-readiness-v2)

- `agent-readiness-v2/land-expansion-leasing-farmer/stage-7-settlement-and-profit.md` — verifies the fixed Night order and that `bankruptcyReason`/`isBankrupt` gate snapshots, dispatcher and scoring; confirmed.
- `agent-readiness-v2/risk-first-insurance-farmer/stage-6-settlement.md` — verifies `paymentFailureCandidate`, `OVERDRAFT_DISTRESS` and the shared bankruptcy predicate; confirmed.
- `agent-readiness/implementation-status.md` §Second/Third pass — insurance/credit Night wiring and the duplicate-notice fix; no transient notice-id crash appeared in this audit's probes.

## Proposed fix (prose only — not implemented)

1. `src/farmbench/engine/finance/lending-night.ts#interestAccrualNight`: move `settleDueCreditDisbursements` (`:56`) before `serviceDueTermLoans` (`:55`), or defer maturity checks one day, so a disbursement landing on a maturity day can actually prevent default.
2. `src/farmbench/engine/finance/lending-night.ts#covenantsNight`: evaluate the `negativeCashDays`/`insolventDays` counters (`:115-120`) before `applyOverdraftDistress` (`:106`) and `mandatoryPaymentFailure` promotion (`:108-114`), making the 3-day distress and 5-day terminal counters consistent within a Night.
3. `src/farmbench/runner/dispatcher.ts` bankruptcy gate: include the failed installment id/kind in the `BANKRUPT` result `data` (currently only `reason`), so the agent sees which payable caused termination without a separate state read.

See `findings-and-fixes.md` F-09 (Medium).
