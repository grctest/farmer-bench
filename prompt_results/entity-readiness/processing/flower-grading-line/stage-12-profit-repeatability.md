# Stage 12 — Profit, invariants and repeatability

**Verdict: Not verifiable from source (no runtime run); technical support partial, economic viability unestablished.** Evidence: **source-verified** for mechanics; **committed-artifact** for published reference bands.

## Analysis

- **Fixed seed / ruleset:** recorded seed `3`, ruleset `standard`, opening `standard`, 365-day horizon. Per hard constraint, no dispatcher probe and no tests were run; runtime behavior was **not re-probed**.
- **Cost stack (source-derived):** bench capital 350,000c, capacity 300 kg/day, labour 12 min/kg × 30c/min, energy 2c/kg, 15% value premium; bouquet capital 1,800,000c, capacity 160 kg/day, labour 40 min/kg × 25c/min, energy 60c/kg, yield 0.92, register 4,200c/kg; packaging 3c/kg when flagged. All posted through `postLedgerEntry` from lot quantity and published rates.
- **Revenue stack (source-derived):** graded flower lots settle at grade-adjusted quote (`GRADE_DISCOUNTS` 0/0.08/0.22/0.65) via `settledLotPriceCents`; `processed_bouquet` at the register price with the persisted-grade haircut. No caller price.
- **What cannot be established from source:** a 365-day reconciliation of line cost vs booked sales, a second-season repeat of batch/shelf-life/grade distribution, and line-specific profitability. The published reference artifacts are whole-farm and marked seed-specific (committed artifacts, not current-runtime proof). Per the prompt, neither generic reference profitability nor one seed establishes line profitability.
- **State persistence mechanics (source-verified):** line and batch seams are optional, canonically omitted when absent, validated by `assertStateInvariants`/`assertValueAddedState`; shelf-life `spoiled`/`gradedSpoiled` stamps make Night writes single-shot; `batchSequence` is a retained high-water mark. These support repeatability structurally but do not prove a season run.

## Evidence matrix

| Required property | Present? | Source |
|---|---|---|
| Fixed-seed 365-day reconciliation of line costs vs sales | **Not re-probed** | hard constraint |
| Second-season persistence of batch/shelf-life/grade distribution | Structural support only | invariants + high-water marks |
| Technical support vs economic viability reported separately | Yes (this document + README) | — |
| Source-derived impossibility / capacity gap | Yes: no `flower_grading_line`, kg capacity not bunches | FG-01 |

**Conclusion:** technical support is **Partial**; economic viability is **Not established** without a runtime probe. The Critical/High gaps (FG-01, FG-02, FG-05) must be fixed before a line-specific profitability claim is meaningful.
