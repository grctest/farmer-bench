# Stage 12 — Economics, profit, invariants and repeatability

Prompt section 3.12.

Evidence class: **source-verified** only; no fixed-seed season was run.

## Evidence matrix

| Item | Source | Evidence |
|---|---|---|
| Wage reconciliation | `updateWorkerDay` accrues `paidHours * hourlyWageCents`; `settleWorkerPay` moves it to `wagesPayableCents` once; `pay_payroll` is the only cash debit | `engine/labor.ts`; `engine/labor-system.ts`; `tools/registry/labor-payroll.ts` | source-verified |
| Milk revenue | `collect` books a ledger-neutral lot at catalog value; `sell_product` prices from the frozen component/SCC multiplier and `milkOutletBlock` | `registry-livestock.ts`; `engine/dairy-operations.ts#milkOutletBlock` | source-verified |
| Quality deductions | SCC discount + calibration ×0.9 + tank dump share + incident write-down | `engine/dairy-operations.ts#milkSccDiscountFactor`; `registry-livestock.ts` | source-verified |
| Payroll penalty | `payrollPenaltyCents` compounds; `compPremiumCents` from `workersCompPremiumCents` | `engine/labour-management.ts`; `engine/labor-system.ts` | source-verified |
| Employment costs | overtime `overtimeMultiplier` (never applied to milking, MILK-11); comp premium; onboarding ramp | `engine/labor.ts#updateWorkerDay`; `engine/labour-ramp.ts` | source-verified |
| Invariants | specialty in vocabulary; `milkingsToday` integer≥0; `milkingsPerDay` 2|3; `milkingQueued` boolean; `milkingWagePaidOrdinal` positive ordinal | `engine/state/invariants-extra.ts`; `engine/state/invariants-livestock.ts` | source-verified |
| NAV | milk lots in inventory; `wagesPayableCents` in payables; herd value | `engine/scoring.ts` (payables/unpaid wages) | source-verified |
| Scoring | `scoreFarmRun` includes herd, inventory, payables | `engine/scoring.ts#scoreFarmRun` | source-verified |
| Second season | specialty, skill, `milkingsPerDay`, SCC, mastitis, withdrawal ticks are plain persisted state; no year-boundary reset | `engine/state/*`; `engine/livestock-tick.ts` | source-verified |
| Guard paths fail safely | see stage 10 | `registry-livestock.ts` | source-verified |
| 365-day fixed-seed run | **not run** | — | not re-probed |

## Economics summary (source-derived)

- Milk revenue is the frozen component/SCC multiplier on the settled lot, priced
  at `sell_product`; quality deductions are real and persisted.
- A milker is paid `parlorMilkingHours(head, milkingsPerDay)` × band rate once
  per herd-day on the first session, regardless of how many sessions then run
  (**MILK-11**, Low). `overtimeAllowed: false` means the published overtime
  multiplier never applies to a milking hand.
- There is no separate milker wage band: pay is the underlying role band
  (`ROLE_WAGE_BAND`), so there is no milker-specific premium to reconcile.
- The stall cap does not scale the collected volume (**MILK-01**, Medium), which
  weakly under-charges labour relative to cows milked.
- Payroll penalties and workers-comp premiums are quoted at Night and settled
  through `pay_payroll`.

## Verdict

**Technical support:** partial (see findings). **Economic viability:** not
established — no fixed-seed 365-day run was performed, and milker profitability
must not be inferred from the scripted reference or one seed.
