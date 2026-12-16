# Findings and fixes — elevator settlement ticket

Verdict **READY-WITH-GAPS**: the live settlement is reconciled and grade-aware; the published
calculator is a divergent legacy formula.

## F1 [Medium] `elevatorSettlementCents` numeric overload disagrees with the ticket

- **Where:** `src/farmbench/engine/elevator.ts#elevatorSettlementCents` (`:296-313`).
- **Why:** the numeric form omits shrink, handling, freight, bin-mixing, inspection dockage and
  queue cost; it has no internal caller but is publicly exported
  (`public/engine.ts:477`) and documented as a calculator, so an agent can read it as authority.
- **Fix:** deprecate/remove the numeric overload or route it through `buildSettlementTicket` with
  explicit zero lines; update the authority map and docs.
- **Evidence:** source-verified; disclosed in `src/farmbench/validity/authority-map.ts:39-44`.

## F2 [Low] Two different numbers are both called a grade discount

- **Where:** `src/farmbench/tools/registry/logistics.ts:1879-1896`, `:2105-2106`.
- **Why:** `gradeDiscountCents` is derived from the paid price (folding settled-value/quality
  factors), while `canonicalGradeHaircutCents` is the table value from
  `gradeDiscountFromPriceCents`; the ticket shows both without explaining the delta.
- **Fix:** rename the derived line and reconcile the difference.
- **Evidence:** source-verified.

## F3 [Low] Inspection dockage is silently truncated to sale revenue

- **Where:** `src/farmbench/tools/registry/logistics.ts` (`adjustment = Math.min(extraDockageCents, sale.revenueCents)`).
- **Why:** a large revealed defect can exceed revenue; the cap hides the shortfall.
- **Fix:** report the untruncated dockage and a capped flag.
- **Evidence:** source-verified.

## F4 [Low] Bin-mixing penalty is per-sold-lot, not per-bin

- **Where:** `src/farmbench/engine/elevator.ts#binGradeAfterMixing`; `logistics.ts:1690-1710`.
- **Why:** only the sold lot is regraded from moisture spread; other lots in the bin keep their grade and grade spread is ignored.
- **Fix:** blend the bin's quality by quantity and apply it to every lot from that bin.
- **Evidence:** source-verified.

## Verified working

- **source-verified** `buildSettlementTicket` is the live formula (`settle_elevator` and `haul_load`),
  prints every deduction as a line and sums exactly to net.
- **source-verified** The live ticket is reconciled to posted cash and fails closed on variance.
- **source-verified** `inspectionDefectReveal` is live, seeded, and a revealed defect downgrades the
  grade that prices the lot.
- **source-verified** Bin mixing changes the grade and therefore the settled price.
- **source-verified** `gradeDiscountFromPriceCents` uses the canonical `GRADE_DISCOUNTS` object on the
  live path.
- **source-verified** `settle_elevator` is registered, mutates state and posts cash.
