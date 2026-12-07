# Postharvest lines - entity readiness audit

Entity: `wash_pack / hydro_cooler / forced_air_cooler / grader_sizer` post-harvest line family.
Fixed evidence setup: seed 42, current ruleset, opening scenario "standard diversified farm", horizon 365 days.

## Overall verdict

**Partially functional.**

- Technical support: **Partially functional.** Lines build with capital and NAV, process real lots with capacity/trim/premium, age and spoil nightly, and are observable. The main defect is sale-gate outlet parity: a spoiled graded lot is gated only on `sell_direct` and the community outlet, not on `sell_spot`, the elevator, or `sell_product`'s crop redirect. The premium is also recognised as income at processing time rather than at sale.
- Economic result: **Not verifiable.** No dispatcher probe was run.

## Notable premise corrections (source-first)

- `POSTHARVEST_PROCESSING_WINDOW_DAYS = 7` is a capacity day-key retention window (capped to 3 retained keys), **not** shelf life. Shelf life is `POSTHARVEST_GRADED_SHELF_LIFE_DAYS = 7`.
- `POSTHARVEST_LINES` contains a fifth kind, `flower_grading`, so `MAX_POSTHARVEST_LINES = 8` bounds five kinds, not four.

## Files

- `stage-01-identity-line-profile.md`
- `stage-02-build-capital.md`
- `stage-03-batch-processing-lot-minting.md`
- `stage-04-shelf-life-spoilage.md`
- `stage-05-sale-gate-price-authority.md`
- `stage-06-postharvest-interaction.md`
- `stage-07-observation-alerts.md`
- `stage-08-failure-modes-recovery.md`
- `stage-09-profit-invariants-repeatability.md`
- `findings-and-fixes.md`
- `verification.md`

## Finding counts

Critical 0 - High 1 - Medium 2 - Low 2.
