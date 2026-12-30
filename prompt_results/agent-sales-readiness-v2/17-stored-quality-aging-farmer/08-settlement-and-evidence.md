# 08 — Settlement and evidence: does the value land in cash, NAV or standing?

## Fixed-seed 365-day run

`probes/probe-full-year-fast.ts` runs three seed-1 scenarios for a full
365-day clock (real engine Night ticks, public dispatcher tools). Clock
tick/day/phase stayed `tickOk: true` at the checkpoints. Final cash and NAV
are the run's own books after the settlement (this run skipped day-phase
activity, so the year's operating charges are not offset by other income —
the settlement delta is the relevant number).

| Scenario | Sale day | Grade | Qty | Settle c/bu | Cash delta | Final cash | Final NAV |
|---|---|---|---|---|---|---|---|
| EARLY | 1 | US No. 1 | 1000 | 460 | 460,000 | — | — |
| LATE | 365 | sample | 636 | 211 | 134,196 | 262,106 | 11,503,224 |
| DRIED day 84 → 365 | 365 | sample | 605 | 238 | 143,990 | 238,318 | 11,479,436 |

Settlement ticket evidence from `LATE_DAY_365`:

- `grade: 'sample'`, `gradeDiscountCents: 43216`, `paidQuantity: 636`,
  `priceCentsPerUnit: 211`, `revenueCents: 134196`, settlement lines
  `gross 134196`, `deductionsCents: 0`.
- Quote at the same moment: `marketPriceCentsPerUnit 453`,
  `gradeAdjustedMarketPriceCents 385`, `priceCentsPerUnit 211`. The 174 c/bu
  gap is the hidden 45.2% `storageLossPct` dock (`rootStorageSettlementDock`
  capped at 0.6) — a real cash effect that no grain readout published.

Buyer standing: the run has no delivery misses and
`extendedSystems.marketSalePaths.counterpartyStanding` remains `null`
(default standing 50); no buyer-standing change was triggered by the storage
mechanism. The value lands in cash/NAV, not standing.

## Supporting seed-1 dispatcher probe

`probes/probe-dispatcher-aging-fast.ts` (82 simulated nights, same seed) gave
the intermediate steps and proved the public tools actually work:

1. `get_observation` at harvest: lot row has `grade: 'US No. 1'`,
   `storedYearIndex: 0`, `storedDay: 1`, but **no** `storageLossPct` and no
   `storability`.
2. 42 nights: `grade: 'US No. 2'`, hidden `storageLossPct 0.0429`, quote 432.
3. 82 nights: `grade: 'US No. 3'`, hidden `storageLossPct 0.0855`, quote 400.
4. `manage_storage action=dry` (dispatcher) → `OK`, cost 5,508c, 3 moisture
   points removed; grade stays `US No. 3`, `storageLossPct` resets to 0,
   `storedDay` resets to 84; quote 400 → 437.
5. `settle_elevator` (dispatcher) → `OK`, `priceCentsPerUnit: 437`,
   `grade: 'US No. 3'`, `gradeDiscountCents: 20401`, `paidQuantity: 887`,
   `settlementCents: 387619`.

The pure-engine probes (`probe-quality-arithmetic.ts`,
`probe-settlement-math.ts`) independently confirm the ladder, the drying
non-recovery and the `storageLossPct` dock arithmetic.

## Is the mechanic cosmetic?

**No — it is real cash, but only partially observable and only partially
reversible.** A stored grain lot regrades nightly, the regraded grade reaches
the elevator ticket, and the hidden `storageLossPct` docks the payout. What is
missing is the pre-sale readout of that loss and the effect of drying on the
already-lost grade.

## Full-day-phase season note

A full 365-day run with every day-phase tick was attempted
(`probes/probe-stored-quality-season.ts`), but each day-phase tick costs
several seconds on this host (load average ~14); 1,460 ticks did not finish
within the audit window. The night-tick year above exercises the same
`market-system` / `agronomy` night writers and the same public tool surface
for every day of the year, and the numbers are deterministic for seed 1.

