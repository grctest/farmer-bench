# Gate 08 — valued-and-refused-correctly

Valued and refused correctly — every sale, processing, donation, disposal and collateral path consumes the same persisted condition, grade and safety truth.

| Trace item | Evidence | Source symbol / state |
|---|---|---|
| Public tool/action + schema | Crop sale/disposal outlets; sprayer sale/auction/collateral | `src/farmbench/engine/market-sale-paths.ts#settledLotPriceCents`; `src/farmbench/engine/machinery.ts#auctionSettlement` |
| Registration/availability predicate | Outlets read persisted residue/grade/safety/condition — no caller grade/price override | caller-override refusal |
| Handler | Settlement prices from effective grade with contamination/efficacy multipliers | `src/farmbench/engine/sprayer-hygiene.ts#contaminationFactor`; `#sprayEfficacyMultiplier`; `src/farmbench/engine/drying.ts#effectiveGradeForLot` |
| Engine mutation | MISSING — buyer refusal for residue-contaminated lots is dockage/grade-driven; no dedicated sprayer-residue REFUSAL code path analogous to harvest mismatch gates was verified | MISSING — residue-specific refusal code |
| Scheduler/Night caller | N/A — valuation at sale/disposal time, not scheduler | sale-time gate |
| Persisted state | Lot residue/contamination and machine condition persisted to valuation | lot + machine state |
| Observation/alert | Grade/dockage observations explain discount cause | valuation observations |
| Recovery action | Cleaning one sprayer does not erase another machine/field contamination (per-machine/field register) | `src/farmbench/engine/sprayer-hygiene.ts#registerSprayer` scoping |
| Buyer/disposal gate | Alternate buyer, donation, feed diversion, custom spraying, insurance, salvage and ownership-transfer attempts consume the same gate | anti-laundering gate |
| Ledger/NAV settlement | Sale proceeds and collateral value settle once into cash/receivables/NAV | `src/farmbench/engine/scoring.ts#computeNav`; `#forcedLiquidationNav` |

Verdict: Partially functional

Evidence class: source-verified
