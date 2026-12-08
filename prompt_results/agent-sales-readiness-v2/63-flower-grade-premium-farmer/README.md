# 63 - flower-grade-premium-farmer

Lens: `florist_a` / `florist_b` / `florist_c` / cull haircuts come from the lot, interact with standing, and cannot be regraded by a caller at sale time.

## Overall verdict: Partially functional

Original verdict -> enhanced verdict: **Partially functional -> Partially functional (unchanged)**.

- **Technical result:** Partially functional. The florist grade ladder is published, stamped from harvest quality, persisted on the lot, and read at settlement via `qualityAdjustedPriceCents`; a caller `grade` is ignored on the main sale tools. Standing scales the direct-channel price, but it is applied twice, so the combined price is not the documented single multiplier.
- **Economic result:** Grade haircuts do reach raw bunch cash through `sell_direct` and `settle_florist_demand`. Standing's economic weight is overstated by the double application.

Fixed evidence: seed 42 (prompt suggests `--seed 1`), current ruleset, "standard diversified farm", 365 days. No dispatcher probe was run.

Enhancement pass: re-verified all 5 findings against current source - 4 confirmed, 1 corrected (F63-1 scope: the double standing only applies once a prior standing exists, and it reuses the same blended score; it duplicates F61-4), 0 invalidated, 1 new Low (direct-sale grade eligibility bypasses `persistedFlowerSaleGrade`). Verdict unchanged.

## Stage documents

- [Stage 1 - Orientation](stage-1-orientation.md)
- [Stage 2 - Grade truth from lot](stage-2-grade-truth.md)
- [Stage 3 - Published haircut table](stage-3-haircut-table.md)
- [Stage 4 - Standing interaction](stage-4-standing.md)
- [Stage 5 - No regrading by caller](stage-5-no-regrade.md)
- [Stage 6 - Lot value cap](stage-6-lot-value-cap.md)
- [Stage 7 - Tool and catalog wiring](stage-7-tool-catalog.md)
- [Stage 8 - Settlement and evidence](stage-8-settlement.md)

## Findings and method

- [Findings and fixes](findings-and-fixes.md)
- [Verification](verification.md)
