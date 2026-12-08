# Flower cutting crew readiness

Entity: `flower_cutting_crew` (hired/owner cutting capacity for `cut_flowers` and `sunflower_flowers`).
Fixed evidence setup: seed 42, current ruleset, opening scenario "standard diversified farm", horizon 365 days. Runtime behaviour is **not re-probed**.

## Overall verdict

- **Technical support: Partially functional.** The specialty, per-cut hours, PPE gate and pay posting now exist (`WORKER_SPECIALTIES.flower_cutter`, `FLOWER_CUT_HOURS_PER_ACRE`, `postFlowerCutLabour`, `flowerCutPPEStocked`), but the live flower harvest order is created as operation `harvest`, so the `cut_flowers -> flower_cutter` mapping is never consulted; the per-cut posting does not check the cutter's specialty; and the completion path falls back to a cash-only charge that still completes the cut when the crew/PPE gate refuses.
- **Economic result: Not verifiable from source alone.** No dispatcher probe was run; no crew profitability claim is made.

> Note: the prompt's premise ("no flower-cutting specialty, no per-cut hours") is stale relative to current source. The specialty and per-cut hours exist today and are recorded as resolved; the remaining defects are the wiring gaps below.

## Files

- [stage-1-3-hiring-qualification.md](./stage-1-3-hiring-qualification.md) - stages 1-3
- [stage-4-5-hours-fatigue.md](./stage-4-5-hours-fatigue.md) - stages 4-5
- [stage-6-7-ppe-cost.md](./stage-6-7-ppe-cost.md) - stages 6-7
- [stage-8-9-assignment-crop.md](./stage-8-9-assignment-crop.md) - stages 8-9
- [stage-10-11-failure-profit.md](./stage-10-11-failure-profit.md) - stages 10-11
- [findings-and-fixes.md](./findings-and-fixes.md)
- [verification.md](./verification.md)

## Finding summary

Critical 0 / High 3 / Medium 2 / Low 2.

## Enhancement pass

- Verdict unchanged: Partially functional -> Partially functional (technical support); economic
  result still not verifiable from source.
- FCC-01..FCC-06 re-verified at their current source locations; FCC-02's fix extended to gate on
  `workerAvailable`; one new Medium finding (NEW-01: the flower-cut posting key is not field-scoped).
- Counts: confirmed 6 · corrected 0 · invalidated 0 · new 1. Runtime not re-probed.
