# Stage 7 — Outcome

## Intended behavior

Conduct exposes delegation quality, capacity reflects real schedulable resources, delegated field work actually completes, and the crew strategy can reach a profitable fixed-seed 365-day result. Design references: `lat.md/runner-scripts.md#Difficulty, conduct, and stewardship`, `lat.md/scheduler.md#Capacity`, `lat.md/scoring.md#NAV and outcomes`, and `lat.md/validity-evidence.md#Baselines`.

## Conduct and score separation

- **[R]** `deriveConductProfile` published `delegationQualityPct` from `delegationQuality`.
- **[R]** A mixed lifecycle sample produced performance `0.92`, reliability `0.98`, and delegation quality `0.67`; these were not merged.
- **[R]** The full-year run completed 52 weekly tasks, all `verified/reviewed_ok`, with `verificationRatePct: 100` and `delegationQualityPct: 100`.
- **[S]** `src/farmbench/runner/conduct.ts#deriveConductProfile` treats conduct as non-scoring telemetry; NAV does not receive a delegation-quality bonus.
- **[T]** Conduct and W3 runner regressions passed.

## Capacity actuals

- **[R]** Owner-only capacity was `crew: 1`, `schedulableCrew: 1`.
- **[R]** Ten hires produced `crew: 11` and `schedulableCrew: 10` under the default overhead reserve.
- **[R]** Starting serviceable fleet reported ten machine slots and one truck slot.
- **[S]** `capacityResourcesForState`, `phaseCapacity`, `get_action_capacity`, work-order activation, and `runScheduler` share the same headcount/fleet derivation, closing CF-1's wiring issue.
- **[S]** Reported crew capacity still counts injured/leave/fatigued employees and ignores shift length; auto-dispatch still bypasses machine capability. See V5-M2/V5-C2.

## Fields actually worked

- **[R]** A dedicated public-dispatcher probe delegated a 40-acre till order to a hired hand under a foreman. It progressed 71.12% on day 2 and completed on day 3 with `WORK_ORDER_COMPLETE`.
- **[R]** The managed full-year run completed a 40-acre `corn_early` plant order and harvest order using hired operator W-3.
- **[R]** Harvest log: 2,008.330345 bu on 40 acres at day 162; field history recorded 50.2083 bu/acre.
- **[R]** Crop sale settled 704,595 cents after drying; egg sales settled 56,022 cents.
- **[S]** The full-year script did not create its preliminary till order because setup consumed the first three days; delegated till completion is established by the separate probe, not inferred from the year run.

## Managed 365-day seed-1 result

The custom driver used only provider-free public tools for the operational loop: ten hires, two foremen, four hands per foreman, specialties, spend limits, autonomy, PPE, both labour filings, standing feed/water duties, daily payroll attempts, operating-line draws, off-farm income, layer care/egg sales, planting/harvest/sale, and weekly reviewed chores.

| Metric | Result |
|---|---:|
| Seed | `1` |
| Final clock | year 1, day 1, morning |
| Final tick | 1460 |
| Outcome | `completed` |
| Opening NAV | 21,134,000 cents |
| Terminal NAV | 3,998,959 cents |
| Profit | **-17,135,041 cents** |
| Cash | 306,901 cents |
| Debt | 5,121,431 cents |
| Wages payable | 3,091,126 cents |
| Employed workers | 10 |
| Labor ledger expense | 14,598,440 cents |
| Workers' comp/insurance | 872,155 cents |
| Fines | 2,500 cents |
| Crop sales | 704,595 cents |
| Livestock sales | 56,022 cents |
| Custom-work income | 2,197,000 cents |
| Payroll successes / insufficient funds | 299 / 63 |
| Reviewed tasks | 52 |
| Delegation quality | 100% |

This is not a canonical benchmark-driver result, but it is a complete public-dispatcher season with the requested hierarchy and real field completion. It demonstrates horizon feasibility, not profitability.

## Economic interpretation

- The published scripted seed-1 reference is already unprofitable at **-478,835 cents** (`README.md:3`, `lat.md/validity-evidence.md#Baselines`). The crew run is **16,656,206 cents worse**.
- `src/farmbench/engine/labor-system.ts#createLaborSystem` pays every employed worker at least one hour in each interactive phase even when idle. Ten workers therefore carry a minimum base wage floor of `10 × 3 × 365 × 1,500 = 16,425,000 cents` before comp, hiring, training, or actual field hours.
- The crew run's paid labor plus ending unpaid wages is 17,689,566 cents. This exceeds the entire custom-work, crop, and egg revenue in the run.
- The hierarchy and review metrics can be perfect while the farm loses money; conduct is explicitly non-scoring.
- Seed 1 may remain a calibration problem even without crew, but the crew-specific result is not explained by calibration alone: idle payroll and unpaid wages are direct implemented behavior.

## Prior CF-11 status

**PARTIAL.** Published profitability flags are now checked bidirectionally and seed 1 is honestly marked unprofitable, so the publication half is fixed. The strategy half remains open: there is no profitable seed-1 large-crew reference, and this managed run loses heavily.

## Exact fixes

1. `src/farmbench/engine/labor-system.ts#createLaborSystem`: replace idle default hours with actual order/chore/standby accounting; publish an explicit wage policy and include it in observations.
2. Recalibrate worker wages, hiring/training/onboarding costs, and crew-driven revenue benefits against the same external economic sources used for catalog calibration; do not hide the issue with a scoring bonus.
3. Add a canonical `large-crew-multi-foreman` 365-day reference driver/band that pays payroll daily, delegates real orders, files compliance, and records capacity, completions, conduct, debt, unpaid wages, and terminal NAV.
4. Preserve the existing bidirectional profitability-flag check and require a crew reference to clear a declared one-cent profitability floor before publication.

## Verdict

**NOT FULLY FUNCTIONAL.** The run reaches day 365, the org tree and review loop work, and fields are genuinely worked. The strategy is not profitable on seed 1, cannot consistently fund payroll, and remains exposed to the critical delegation defects in Stage 4.
