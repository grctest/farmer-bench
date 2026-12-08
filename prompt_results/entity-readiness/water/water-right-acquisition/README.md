# Water-right acquisition and feasibility (`WR-/WELL-<fieldId>`) — FarmBench entity audit

Entity: one water right as dated state (`WR-<fieldId>` surface, `WELL-<fieldId>` well) and the acquisition/feasibility path that prices and gates it.

## Overall verdict

**Partially functional.** (original verdict -> enhanced verdict: **Partially functional -> Partially functional**; the re-verification confirmed the verdict but not the finding mix.)

- **Technical support: Partially functional.** `buy_water_right` is catalog-sourced, handler-priced, capped and posted once; `checkIrrigationFeasibility` implements every named rejection non-destructively. Gaps: a same-year re-purchase resets the allocation, a pivot/home_yard parcel can get a free legacy right/well without buying, rejection codes name no enabling tool, and the setback gate is opt-in/forgeable.
- **Economic result: Not verifiable (source-only).** Prices and costs are deterministic; the return on a right needs a runtime probe (not authorized).

Setup: seed 42, current ruleset, "standard diversified farm", 365 days. Runtime **not re-probed**.

### Enhancement pass

Re-derived every finding from current source. Counts: **confirmed 9 / corrected 1 / invalidated 0 / new 1**. WA-06 was regraded Low -> Medium (a 1-year right remains valid for two crop years, so the purchase delivers two annual allocations). New: NEW-01, a purchased right bypasses the parcel irrigation-capability gate. No runtime probe was performed; see [verification.md](verification.md) and [findings-and-fixes.md](findings-and-fixes.md).

## Acquisition price (source-verified, 40-acre field)

- 1 year domestic well: `25×2,500 + 150×100 + 40×1,000 = 117,500¢`.
- 1 year surface right: `80×2,500 + 420×100 + 40×1,000 = 282,000¢`.
- Years capped at 10 (`MAX_WATER_RIGHT_YEARS`). Caller `acres` is ignored; the right always covers `field.acres`.

## Deliverables

- [stage-01-identity-acquisition.md](stage-01-identity-acquisition.md)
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

High 2 · Medium 5 · Low 4 (after the enhancement pass; originally High 2 · Medium 3 · Low 5).
