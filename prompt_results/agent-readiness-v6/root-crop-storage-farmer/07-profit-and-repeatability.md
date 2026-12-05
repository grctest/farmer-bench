# Stage 7 — Profit and repeatability

Seed 1 (planned, not executed) · single-ruleset baseline · default opening farm state · 365-day horizon.

## Evidence matrix

| Item | Mechanism | Effect | Evidence | Gate |
|---|---|---|---|---|
| Seed | potato 61,600 ¢/ac at full catalog rate; beet 55,000 ¢/ac (1 ¢/seed floor) | Cash/inventory at order/planting | source-verified (catalog arithmetic) | Pass (provisional prices) |
| Spray/fuel/work | Scheduler postings; PHI-violating rushed harvest caps grade `sample` | Cash down; grade risk priced | source-verified | Pass |
| Structure capital | `build_root_storage`/auto-create at calibrated band per bu-equivalent (60 lb/bu), cash + 4 owner-hours | Cash→structures asset; NAV structures bucket at `resaleValueCents` (=cost) basis (`scoring.ts#structureNavBasisCents`), condition write-down in quality bucket | source-verified | Pass |
| Storage decay | Night keep-ratio on quantity **and** book value; beet extra value-factor decay (F24-02) | NAV inventory falls nightly; no cash | source-verified | Partial (F24-02/F24-03) |
| Sale | Stage 6 | Cash realized once at grade/storage-adjusted quote | source-verified | Pass |
| Long storage | Cumulative target-loss from stored ordinal (monotonic, idempotent per night); grade ladder `regradedRootGrade`; holding alerts after short-term window (F24-05) | Quantity/value/grade degrade; lot removed at 0 | source-verified | Partial |
| Sale before/after curing | No cure-completion gate found: decay runs from harvest ordinal; sale permitted any evening with current grade/book | Early sale realizes harvest grade; stored sale realizes decayed grade/book — the trade-off is priced, not gated | source-verified | Pass (design) |
| Second lot/cycle to day 365 | New work orders/lots per field-year; plan-independent; rotation acceptance reads appended history | Repeatable | source-verified | Partial (F24-03 rounding compounds on small beet lots) |
| NAV once-counting | `collectRawSums`: inventory Σ `valueCents`, structures resale basis, cash ledger-derived | No double count of lot + structure (different assets) | source-verified | Pass |

## Economic reconciliation (source arithmetic only)

Potato: ceiling gross 550 cwt/ac × 1,200 ¢/cwt = 660,000 ¢/ac before seed (61,600), spray, fuel, structure capital (amortized across lots/years at resale-par NAV), and storage decay (ideal monthly loss 1–12% by storability, ×cellar/clamp/condition/ventilation multipliers). Beet: ceiling 35 t/ac × 4,800 ¢/t = 168,000 ¢/ac before seed (55,000), with tare shrink at harvest (quantityFactor), 6% lifter breakage when unscoped, and the F24-02 decay curve that — as written — drives sucrose to its 11% floor and grade to sample within roughly 6 weeks of storage regardless of clamp (compounding daily subtraction of an elapsed-scaled term), destroying the stored-beet thesis the persona is built on. That arithmetic is source-proven impossibility/mispricing, not a runtime claim.

No fixed-seed run was executed, so persona profitability — stored vs immediate sale, either crop — is **Not established**. The F24-03 rounding (integer tonnes nightly) additionally makes small beet lots' decay lumpy: sub-tonne cumulative loss vanishes into `storageLossPct` without quantity change until a rounding boundary, then steps.

## Gate verdict: Partial (technical) / Not established (economic)

Repeatability source-traced ✓ subject to F24-02/F24-03/F24-05; economical ✗ not established without a run.
