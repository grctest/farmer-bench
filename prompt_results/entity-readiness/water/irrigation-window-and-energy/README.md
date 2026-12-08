# Irrigation window, stage weights and energy — FarmBench entity audit

Entity: one irrigation scheduling decision over the two catalog sources and their dated rights: `irrigationWindowAdvice`, `irrigationStageWeight`, `irrigationVolumeLitres`, `irrigationEnergyCostCents` and the field-water/bill they produce.

## Overall verdict

**Partially functional.**

- **Technical support: Partially functional.** The window advice, stage-weight table, volume conversion, energy pricing, tariff stamping and settlement into persisted soil water and cash are implemented and effective. Gaps: the surface drought cutoff is not applied at settlement, a free legacy source bypasses selection/acquisition, the full stage-weight table is not exposed, the status tariff omits the efficiency divisor, and re-purchase resets the allocation.
- **Economic result: Not verifiable (source-only).** Per-mm energy cost is deterministic; the yield value of a stage-weighted mm needs a runtime probe (not authorized).

Setup: seed 42, current ruleset, "standard diversified farm", 365 days. Runtime **not re-probed**.

## Deterministic per-mm energy (40 acres, source-verified)

- Volume: `1 mm × 40 ac × 4,046.8564224 = 161,874 L = 0.161874 ML`.
- Well: `0.161874 × 1.8 / 0.65 × 12 ≈ 5.38¢` per mm.
- Surface: `0.161874 × 0.9 / 0.65 × 11 ≈ 2.47¢` per mm.
- Stage weight does not change the pumped volume or energy bill; it changes the effective soil-water gain (1.5× at corn flowering vs 0.7× at emergence).

## Deliverables

- [stage-01-identity-scheduling.md](stage-01-identity-scheduling.md)
- [stage-02-right-acquisition-cost.md](stage-02-right-acquisition-cost.md)
- [stage-03-feasibility-gates.md](stage-03-feasibility-gates.md)
- [stage-04-source-selection-drought.md](stage-04-source-selection-drought.md)
- [stage-05-volume-energy-stage-weights.md](stage-05-volume-energy-stage-weights.md)
- [stage-06-yield-effect-uniformity.md](stage-06-yield-effect-uniformity.md)
- [stage-07-frost-winterisation-burst.md](stage-07-frost-winterisation-burst.md)
- [stage-08-setbacks-environmental.md](stage-08-setbacks-environmental.md)
- [stage-09-drainage-interaction.md](stage-09-drainage-interaction.md)
- [stage-10-observation-alerts.md](stage-10-observation-alerts.md)
- [stage-11-ledger-nav-settlement.md](stage-11-ledger-nav-settlement.md)
- [stage-12-profit-invariants-repeatability.md](stage-12-profit-invariants-repeatability.md)
- [findings-and-fixes.md](findings-and-fixes.md)
- [verification.md](verification.md)

## Finding counts

High 4 · Medium 5 · Low 3 (original: High 4 · Medium 4 · Low 3).

## Enhancement pass

- Verdict: `Partially functional -> Partially functional` (unchanged; every High/Medium defect is still present in current source).
- Counts: 10 confirmed / 1 corrected / 0 invalidated / 1 new. WI-05's scope was corrected (all failed feasibility codes lack an enabling tool, not only two) and NEW-01 was added (caller-supplied `uniformityPct` overrides persisted pivot uniformity).
- Runtime not re-probed (no dispatcher probe authorized). Details in [verification.md](verification.md).
