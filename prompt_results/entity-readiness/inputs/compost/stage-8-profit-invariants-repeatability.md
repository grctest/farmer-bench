# Stage 8: Profit, invariants and repeatability

Entity `compost`. Setup: seed 42 · current ruleset · "standard diversified farm" · 365 days · runtime **not re-probed**.

## Evidence matrix

| Gate | Finding | Class |
|---|---|---|
| At-most-once posting | One balanced ledger write per application ([[../../../src/farmbench/engine/soil-amendments.ts]]:318-353); cash is re-derived from the ledger (363-366). | source-verified |
| Invariants | Records validated against `isAmendmentId`, the 6-record cap and `untilDay ≤ 730` ([[../../../src/farmbench/engine/state/invariants-extra.ts]]:469-483); state invariants run every tick ([[../../../src/farmbench/engine/state/invariants.ts]]:3). | source-verified |
| NAV | Inventory, obligations and debt are in `NavBreakdown` ([[../../../src/farmbench/engine/scoring.ts]]:70-116). | source-verified |
| Year boundary | Duration is 365 days from the application day, so a record applied mid-year stays active into the next year by design (`durationDays` plus `untilYearIndex`, soil-amendments.ts:304-317). | source-verified |
| Second season | A second application while one is active stacks (penalized at the third); a same-day repeat is idempotent. | source-verified |
| Economic reconciliation | No committed compost response benchmark; profile magnitudes are provisional ([[../../../lat.md/crops.md]]:81). | source-verified (absence) |

## Source-derived arithmetic

- Cost: 4,200 ¢/acre.
- Nitrogen: 18 kg N/ha ≈ 16 lb N/ac over a year; at 55 ¢/lb that is ≈ 880 ¢/acre of N value, well below the cost.
- Uptake +4% and water +8% must therefore carry most of the return, and no committed calibration quantifies that benefit. This does not prove the amendment is unprofitable; it shows the return is not established.

## Stage verdict

**Partial.** Accounting, invariants and persistence are supported; **economics are not evidenced** (C-6), and no 365-day run was executed.
