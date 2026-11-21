# Stage 7 — Profit: does election discipline pay over a fixed-seed year?

Intended behavior: `lat.md/scoring.md#NAV and outcomes` makes NAV the single source of truth and `README.md` is candid that the shipped scripted driver is not reliably profitable. For this persona the question is narrower: does using §179/bonus/MACRS/prepaid caps and timely filing change tax due and penalties in a way that rewards discipline over sloppy timing?

## What works now

- **A full 365-day loop is reachable and clean.** Seed-1 runs advanced exactly 1460 ticks to `yearIndex: 1, day: 1`, with `assertStateInvariants` OK and a balanced ledger in both the no-op and filed variants.
- **Tax actions have real cash consequences.** Compared with the no-op year, filing an honest 10M-cent income return with only 100c prepaid reduced end cash by an extra 2,099,995c (filing balance plus 99,995c underpayment penalty) — the penalty is not cosmetic. Property-tax installments and sale gains/losses likewise post real cash.
- **Timing a prepayment is meaningful for an honest filer.** `pay_estimated_tax` before `file_tax_return` reduced the balance due and, when sufficient, avoided the 5% underpayment penalty entirely (Stage 4 probe).

## What is broken or missing now

- **Election discipline is not rewarded because elections are free.** The phantom-deduction probe (Stage 2) filed $100k of income with $20M of expensing and no asset purchases, ended with `taxDueCents: 0`, `taxes` expense 0, no penalty and no audit assessment after a full year. A disciplined filer who buys assets and claims only supported deductions pays more tax than an undisciplined filer who asserts maximum expensing. The narrow strategy's supposed edge is therefore negative.
- **The honest no-op year still loses money.** Seed-1 no-op P&L was -5,407,987c (~-$54k), matching the published reference scale (`docs/reference/scripted-year-baseline.json`). Tax cannot create income; it can only change the size of the loss. This is the cross-persona profitability floor that remains open by design/external data (`lat.md/agent-readiness.md#Final remediation pass`).
- **No tax lever or deadline reaches the agent** (Stages 1/4), so a planner cannot even discover the timing choices without reading source.
- **Profitability measurement is unaffected by filing in the shipped score path.** `scoreFarmRun(opening, terminal)` returned `profitCents: 0` when called with identical opening/terminal states; the meaningful signal is the ledger P&L and terminal NAV, which are dominated by production fixed costs, not by the tax line. There is no tax-efficiency component in scoring.

## Exact fixes

1. Wire the election seam and basis checks from Stages 2–5 so that supported deductions reduce tax while unsupported ones are rejected or audited; this makes discipline strictly better than phantoms.
2. Add a tax-efficiency diagnostic to `scoreFarmRun`/`get_nav_breakdown` (e.g. `taxSavingsCents`, `penaltiesCents`) so a tax-planned run can be compared against a naive run on the same seed.
3. Address the profitability floor with calibrated fixed costs/yields (external economic data required) — out of scope for a local code fix and tracked as the cross-persona `still-open` item TAX-11.
4. Add a seed-1 regression scenario that runs two years, one with timely estimated payments and supported §179/MACRS elections and one without, and asserts the disciplined run has materially higher terminal NAV and zero underpayment penalty.
