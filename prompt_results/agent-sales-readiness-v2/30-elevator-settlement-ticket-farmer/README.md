# 30 - Elevator settlement ticket farmer

**Entity:** haul a graded lot, inspect it, book delivery, call `settle_elevator`, and independently recompute the ticket to confirm defects, dockage and bin-mixing reduce cash.

**Lens:** inspection defects, bin-mixing and dockage adjust the ticket; the live path and the published helper must agree.

## Verdict

- **Overall: Partially functional.**
- **Technical result:** `settle_elevator` is registered and settles through the dispatcher. `buildSettlementTicket` is the live ticket, `gradeDiscountFromPriceCents` is on the live path, and inspection/bin-mixing downgrades do reach the settled grade and the ticket. Drying, shrink, grade haircut, cracked/mixing/inspection dockage and queue idle reconcile to posted cash.
- **Economic result:** most deductions are real, but the tool description promises **mycotoxin dockage** that is computed as `suspect` and only echoed, never charged. Bin-mixing is also penalized twice (grade downgrade plus a separate dockage line). No 365-day run was performed (fixed setup: seed 42, current ruleset, "standard diversified farm", 365 days).

### Enhancement pass

Re-verified by source reading only (no harness run; runtime not re-probed). Verdict unchanged: **Partially functional -> Partially functional**. Counts: **4 confirmed / 0 corrected / 0 invalidated / 0 new**. Every cited symbol and line range still resolves: mycotoxin remains advertised but uncharged (E30-4), bin mixing remains double-charged (E30-3), the `inspect` flag still does not gate the seeded reveal (E30-1), and `elevatorSettlementCents` still has no internal caller (E30-2, documented legacy).

## Files

- [stage-1-2-orientation-inspection.md](./stage-1-2-orientation-inspection.md)
- [stage-3-4-bin-mixing-grade-discount.md](./stage-3-4-bin-mixing-grade-discount.md)
- [stage-5-6-ticket-settlement.md](./stage-5-6-ticket-settlement.md)
- [stage-7-8-wiring-evidence.md](./stage-7-8-wiring-evidence.md)
- [findings-and-fixes.md](./findings-and-fixes.md)
- [verification.md](./verification.md)
