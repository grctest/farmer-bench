# Gate 8 - Valued and refused correctly

**Verdict: PASS**

- Evidence class: source-verified.
- Next-year valuation reads persisted truth: `src/farmbench/engine/scoring.ts#computeNav` (soil N/P/K, compaction, deep compaction, structure condition, standing, honey grade, herd condition); `src/farmbench/engine/state/nav.ts#navFor`, `#terminalNavCents`; `src/farmbench/engine/marketing-contracts.ts#settleDueCollections`; `src/farmbench/engine/buyer-standing.ts#buyerStandingBlock`.
- Refusal after the boundary: `src/farmbench/engine/livestock-sale-gate.ts#livestockSaleGate` compares absolute ticks/ordinals; `src/farmbench/engine/food-safety.ts#lotConsumptionBlock` compares tick holds; `src/farmbench/engine/drying.ts#effectiveGradeForLot` reads lot grade regardless of year.
- Terminal basis is explicit: `navFor` labels `holding` vs `forced`, and `src/farmbench/engine/scoring.ts#bankruptcyReason` forces the liquidation basis.
- No silent regrade to premium at day 365 was found in the sampled outlets.
