# Stage 7 — Solvency

**Question:** does a fixed-seed 365-day year let disciplined borrowing and repayment stay solvent and profitable, or do fixed costs force distress regardless?

## Intended behavior (design docs)

NAV is the single source of truth and bankruptcy is the terminal failure check shared by snapshots, dispatcher and scoring (`lat.md/scoring.md#NAV and outcomes`); `bankruptcyReason` is authoritative (`lat.md/finance.md#Obligations, tax, and bankruptcy`). The reference year is published as evidence, not a profitability claim, and the shipped scripted driver is not reliably profitable across fixed seeds (root `README.md:3-9`). Benchmark validity gates require outcome handling and basis consistency before any leaderboard counts (`lat.md/scoring.md#Rankability and validity gates`).

## What works now (seed 1, probe year)

- A full 365-day dispatcher year with `validateAlways: true` completed cleanly: `bankruptcyReason(state) === null`, `isBankrupt === false`, no `defaultedLoanId`, no `mandatoryPaymentFailure`, `negativeCashDays:0`, `insolventDays:0`, `assertStateInvariants` and `assertLedgerBalanced` both OK at the end. Terminal NAV 21,178,013c from an opening 26,586,000c (about −$5.4M), with minimum cash 4,593,345c over the year and no operating-line debt in the no-action path. This matches the published reference `docs/reference/scripted-year-baseline.json` (seed 1 `outcome:'completed'`, `openingNavCents:26,586,000`, `terminalNavCents:20,951,406`, `profitCents:-5,634,594`).
- The bankruptcy gate itself is live: `bankruptcyReason` returns `loan_default`, `payment_failure_cascade`, `insolvent` (NAV < 0 for 3 days) or `persistent_negative_cash` (cash < −200,000, debt at line, 5 days) and is used by scoring, snapshots and the dispatcher (`src/farmbench/engine/scoring.ts:827-845`, `:313`). `covenantsNight` feeds the counters behind the last two gates (`src/farmbench/engine/finance/lending-night.ts:115-131`).
- Real borrowing and repayment over 11 days (probe B) stayed invariant-clean and ledger-balanced (stages 3-4), so disciplined cash management does not itself cause distress.

## What is broken or missing now

- **LM-5 (High, design, still-open): the year is solvent but unprofitable, and treasury management cannot fix it.** Fixed household draws, upkeep, insurance, lease rent and tax drain cash every night even with zero borrowing; cash earns nothing (no savings/investment tool in the 401-tool registry), while borrowed cash costs a hardcoded 800 bps (stage 4). Borrowing to "manage liquidity" therefore strictly reduces NAV. The reference loses ~$4.9M-$5.6M on seeds 1-3 with no profitability floor, and `scripts/check-reference-year.ts` verifies opening/terminal NAVs but enforces no floor because the economics do not clear one. This is the same cross-persona open item recorded in `lat.md/agent-readiness.md#Final remediation pass (current implemented state)` and `lat.md/validity-evidence.md#Baselines`; it requires external economic data and a product decision, not a local constant.
- The liquidity strategy's real blocker is not the bankruptcy floor — a passive farmer never approaches it on seed 1 — it is the lender layer (LM-1/LM-2/LM-4), which prevents the agent from rolling the operating line or seeing its true position if it ever needed credit. Profitability is orthogonal to the treasury tech tree until the economic model changes.

## Exact fixes

1. **LM-5:** out of scope for a local code fix. Supply calibrated fixed-cost/yield data and set an explicit profitability floor in `scripts/check-reference-year.ts`; then re-run the reference year and record the result in `lat.md/validity-evidence.md#Baselines`. Do not invent arbitrary constants.
2. Before claiming the treasury loop is "playable", fix LM-1/LM-2/LM-4 and add a seed-1 regression that files a complete lender package, rolls the operating line at day 275, borrows and repays within the rolled limit, and finishes the year with `bankruptcyReason === null` and `assertLedgerBalanced` OK.
