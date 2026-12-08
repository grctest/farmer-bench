# 61 - flower-bouquet-value-added-farmer

Lens: bouquets and wreaths as value-added finished goods with a published price, bounded shelf life, preserved source grade and spoilage rejection.

## Overall verdict: Partially functional

Original verdict -> enhanced verdict: **Partially functional -> Partially functional (unchanged)**.

- **Technical result:** Partially functional. The bouquet/wreath/dried lines exist, the nightly shelf-life write-down runs, the expired-lot sale gate fires on the cash outlets, and caller price/grade keys are echoed as ignored. The source grade is inherited onto the finished lot but is never used to price it at any sale outlet, so the advertised grade-preservation mechanic is cosmetic.
- **Economic result:** Bouquet cash is reachable through `sell_product` at the engine register price. Because every finished florist grade settles at the same price, a `florist_c` bouquet earns what a `florist_a` bouquet earns; the grade premium is not realized.

Fixed evidence: seed 42 (prompt suggests `--seed 1`), current ruleset, opening scenario "standard diversified farm", horizon 365 days. No dispatcher probe was run (not authorized); all claims are source-verified or committed-artifact.

Enhancement pass: re-verified all 6 findings against current source - 5 confirmed, 1 corrected (F61-4 scope), 0 invalidated, 2 new (NEW-01, NEW-02, both Medium). The finished-good `sell_direct` path is worse than originally reported: it is unit-blocked, unpriced at `sellSpotLot`, and capped at booked cost. Verdict unchanged because `sell_product` still settles.

## Stage documents

- [Stage 1 - Orientation](stage-1-orientation.md)
- [Stage 2 - Finishing lines](stage-2-finishing-lines.md)
- [Stage 3 - Grade preservation](stage-3-grade-preservation.md)
- [Stage 4 - Published price](stage-4-published-price.md)
- [Stage 5 - Shelf life and spoilage](stage-5-shelf-life-spoilage.md)
- [Stage 6 - Sale tool](stage-6-sale-tool.md)
- [Stage 7 - Caller price](stage-7-caller-price.md)
- [Stage 8 - Settlement and evidence](stage-8-settlement.md)

## Findings and method

- [Findings and fixes](findings-and-fixes.md)
- [Verification](verification.md)
