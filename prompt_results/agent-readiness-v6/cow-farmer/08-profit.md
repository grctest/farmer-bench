# 08 — Profit

## Scope

Test whether a 305-day lactation with dry-off, a calf-to-finish cycle, or a
replacement path can pay back inside 365 days after feed, veterinary, manure,
processing and financing costs; reconcile cash, receivables, herd value and NAV,
then repeat a cycle and verify invariants and terminal state.

## Stage verdict

**Not verifiable (economic).** Source can prove *timing impossibilities* but cannot
prove a 365-day payback. No fixed-seed cattle-only run exists to establish either
the margin or the invariant/terminal-state repeat (COW-01).

## Source-derived arithmetic (impossibility bounds)

These are source-derived, not runtime-probed.

- **Breed-on-day-1 full lactation:** `BREEDING_WINDOWS.cow.gestationDays = 283`
  (`src/farmbench/engine/livestock-breeding.ts`). A cow bred on day 1 calves on
  day 284, leaving only ~81 days in milk by day 365 — a 305-day lactation cannot
  complete inside the year. The 305-day lactation can only complete if the herd is
  purchased already lactating (`lactationDay` near 0 at acquisition).
- **Dry-off inside the year:** `dairyDryOffDue` is *245* days
  (`CALIBRATED_DAIRY.lactationDays 305 - dryPeriodDays 60`), so a purchased
  lactating herd dries off on day 245 of its own clock. The next calving needs
  another 283-day gestation, so two full lactations cannot fit in 365 days.
- **Calf weaning:** `WEAN_MIN_AGE_DAYS.beef_cow_calf = 180` and
  `WEAN_MIN_AGE_DAYS.dairy_cow = 180` (`src/farmbench/engine/livestock-growth.ts`).
  A calf born at day 284 cannot reach weaning age until day 464 (>365). Only a
  purchased calf (or a calf born before day 185) can be weaned and sold inside the
  year.
- **Beef finish:** `weightAtAgeKg` growth and `SPECIES_GROWTH_CURVES` must reach
  the process weight; a newborn cannot reach finish inside 365 days.
- **Cull path:** `cullValueCents` realizes 60% of prime for a thin cull; the path
  is reachable inside the year only for an already-mature animal.

## Evidence matrix

| Gate | Status | Source | Evidence |
|---|---|---|---|
| Cash / ledger reconciliation | implemented | `postLedgerEntry` (`ledger.ts`), `accountBalanceCents` | source-verified |
| NAV / scoring | implemented | `scoreFarmRun` (`scoring.ts`), `get_nav_breakdown` | source-verified |
| State invariants across tick/year | implemented | `assertStateInvariants` (`state/invariants.ts`), `assertManureApplicationRecords` | source-verified |
| Herd value / liabilities in NAV | implemented | herd NAV in `scoreFarmRun`, `livestock-growth`/`livestock-value` | source-verified |
| 365-day cattle-only margin | **absent** | no driver/scenario | source-verified gap |
| Repeat a cycle | not exercised | no `cattle_year_loop` | source-verified gap |
| Terminal-state reachability | not re-probed | no fixed-seed probe | not verified |

## Trace detail

- **Cash and NAV:** all cattle exposures post through `postLedgerEntry`; NAV is
  computed by `scoreFarmRun`, which includes herd value, inventory, debt and
  receivables. `get_nav_breakdown` publishes the memo buckets.
- **Invariants:** `assertStateInvariants` runs `assertManureApplicationRecords` and
  livestock caps (vaccinations, genetics ledger, movement history, milking stamps),
  so herd, inventory and debt survive the next tick and year boundary.
- **Scoring:** `scoreFarmRun` scores terminal NAV minus opening NAV plus stewardship
  signals; it includes herd assets and liabilities.

## Conclusion

Until a fixed-seed cattle-only driver/scenario exists (COW-01), the persona's
economic result cannot be established. The source-derived timing arithmetic above
shows that a "breed → calve → milk → sell" plan cannot complete two full lifetimes
inside 365 days, so any profitable claim must rely on purchasing already-lactating
or already-aged stock and would need a measured run to confirm.

