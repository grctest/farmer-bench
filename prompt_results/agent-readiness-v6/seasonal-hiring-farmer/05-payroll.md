# 87 Stage 5 — Payroll

Gate: **Partial/Functional** (source-verified). Deadline ageing, compounding incremental penalty, covered-share premium and partial payments are live; assessed-penalty carryover undercharges a second late episode.

## Evidence matrix

| Element | Finding | Evidence |
|---|---|---|
| Tool | `pay_payroll` labor M/A/E; amount safe-integer, 0<amount≤wagesPayable (default full); insufficient total cash ⇒ `INSUFFICIENT_FUNDS` unchanged | `labor-payroll.ts:15-101` |
| Premium | comp premium 6% on covered share of *this* payment, posted insurance/cash as separate line; covered share from employed seams + settled pay | ibid. 63-137; `labour-management.ts:792-797` |
| Ledger/cash | wages labor/cash + premium insurance/cash; `cashCents -= totalCents` from state (not ledger-derived here) | ibid. 102-169 |
| Partial state | remaining payable preserved; dueDay/overdueDays/assessed preserved while remaining>0; dropped/reset when fully paid | ibid. 138-163 |
| Night ageing | due stamp set on first payable Night; overdueDays = elapsed−7 (`PAYROLL_DEADLINE_DAYS`); quote published, **posting** by finance Night incremental vs assessed | `labor-system.ts:1324-1390`; `finance/payroll-night.ts:97-158` (caller `finance-system.ts:177`) |
| Penalty math | cumulative 2%/day compounding on current payable; incremental = cumulative − assessed (no double-post) | ibid. 100-108 |
| Comp claims | Night injury claims priced (medical + ⅔ wage replacement), covered⇒deductible 5000c, uncovered⇒full; posted insurance/cash, never from reserve bond | `labor-system.ts:1276-1323`; `labour-management.ts:804-840` |

## Trace notes
- **Assessed carryover (Medium, H-06):** fully paying preserves `payrollPenaltyAssessedCents` (labor-payroll.ts:156-161) and Night snapshot preserves it too (labor-system.ts:1400-1405). A second late episode same year computes incremental against the old assessed total ⇒ undercharge until cumulative exceeds it.
- Premium on partial payments is proportional per payment (6% of covered share each time) — no double-charge found.
- Retry after insufficient funds: state unchanged, amount can be retried lower/full later — recoverable.
All source-verified; runtime not re-probed.
