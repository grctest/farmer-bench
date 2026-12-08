# 62 - flower-specialty-contract-farmer

Lens: recurring florist contracts book delivery slots, lock identity and variety, charge shortfall, and settle from filed terms while caller marks are ignored.

## Overall verdict: Partially functional

Original verdict -> enhanced verdict: **Partially functional -> Partially functional (unchanged)**.

- **Technical result:** Partially functional. The `florist_recurring` programme is published, can be signed, documents can be filed, identity gates run from persisted records, caller grade/variety/price keys are ignored, and the shortfall charge reduces payable cash. The booked delivery slot and due day are validated at signing but never enforced at settlement, and the leftover delivery booking is never cleared.
- **Economic result:** The per-bunch premium and the shortfall charge do reach cash through the posted ledger entry, but a delivery made on the wrong day or in the wrong slot pays the same as an on-time one as long as the bunch count is met.

Fixed evidence: seed 42 (prompt suggests `--seed 1`), current ruleset, "standard diversified farm", 365 days. No dispatcher probe was run.

Enhancement pass: re-verified all 5 findings against current source - 5 confirmed, 0 invalidated, 2 new (NEW-01 High: the programme premium is paid on a sampled identity with no signed contract or filed documents; NEW-02 Low: the grade gate bypasses `persistedFlowerSaleGrade`). Verdict unchanged.

## Stage documents

- [Stage 1 - Orientation](stage-1-orientation.md)
- [Stage 2 - Programme terms](stage-2-programme-terms.md)
- [Stage 3 - Identity and variety](stage-3-identity-variety.md)
- [Stage 4 - Delivery slots](stage-4-delivery-slots.md)
- [Stage 5 - Shortfall](stage-5-shortfall.md)
- [Stage 6 - Documents and gates](stage-6-documents-gates.md)
- [Stage 7 - Tools and caller marks](stage-7-tools-caller-marks.md)
- [Stage 8 - Settlement and evidence](stage-8-settlement.md)

## Findings and method

- [Findings and fixes](findings-and-fixes.md)
- [Verification](verification.md)
