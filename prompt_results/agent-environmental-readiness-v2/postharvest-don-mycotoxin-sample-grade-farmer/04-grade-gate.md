# Stage 4 — Grade gate: does crossing the sample threshold force `sample` in `effectiveGradeForLot` at every outlet, ignoring a caller label?

**Question (prompt §3.4):** does crossing the sample-grade threshold force `sample` at every
outlet, ignoring a caller label? Suspected advisory-only seam: an index displayed but never
gating a sale.

**Verdict: WORKS — the suspected advisory-only seam is resolved (source-verified).**

## What works

- `effectiveGradeForLot` (`src/farmbench/engine/drying.ts:1382-1473`) is the shared gate. It starts
  from the persisted grade (default `US No. 1`), applies refusal/bruise/chilling ceilings, then
  computes `ownMycotoxinRiskIndexForCoStorage` + `coStoredMycotoxinRisk` and returns `'sample'`
  whenever the composed risk is `>= SAMPLE_GRADE_MYCOTOXIN_THRESHOLD (50)` (`:1464-1472`). A
  caller-supplied grade label is never trusted; `refusalReason`, `donRiskPct`, `moisturePct` are
  persisted lot fields. `cropQualityRefusal` (`:1413-1426`) also downgrades on DON/moisture.
- Reached at every grain outlet:
  - **Spot:** `markets-tool-sell-spot.ts:591-627` computes a profile-aware risk and passes it to
    `settlementGradeCapForLot` (`crop-quality.ts:2693-2730`), which returns `sample` when
    `mycotoxinRisk >= threshold` and `sampleDiscount > persistedDiscount`.
  - **Elevator:** `logistics.ts:1720-1742` computes the profile-aware risk and calls
    `effectiveGradeForLot(lot)`, then applies bin-mixing/inspection ladders.
  - **Direct / market channels:** `market-channels.ts:187` calls `effectiveGradeForLot(lot)`.
  - **Limit orders:** `markets.ts:811` (`effectiveGradeForLot`) and `markets.ts:865`, `:1037`
    (sample lots settle at the engine quote, never a caller price).
  - **Specialty/malting:** `markets-specialty.ts:1455-1480` requires
    `harvestedGrade === 'malting'` and passes `donRiskPct`/`fusariumRejected` into
    `maltingContractClaimStatus`, so a DON lot cannot pay the malting premium.
- `settlementGradeCapForLot` is fail-closed for bushel lots with wet hours/DON but no moisture
  reading (`crop-quality.ts:2715-2720`) — a missing reading cannot clear the gate.
- The canonical grade→discount table is one object (`GRADE_DISCOUNTS`), documented in
  `lat.md/catalog-domains.md#Operations catalogs` and used by `gradeDiscountFromPriceCents`
  (`market-sale-paths.ts:384`).

## What is not broken

- The prior report's F5 ("mixed-zone bins keep only a summary DON") was not reproduced: zoned
  harvest mints one lot per zone, each stamped with its own `donRiskPct`
  (`crop-zone-commit.ts:1108-1110`, `:1227-1229`), and co-storage keeps per-lot indexes
  (`drying.ts:1607-1639`). No single summary DON collapses the zones.
- The advisory-only concern is resolved: the index is not merely displayed — it changes payable
  price at all outlets above.

## Residual caveat

The **preview** index used by the agent before sale is mispriced (F1, High — see
`01-orientation.md`); settlement is correct, but the agent's decision surface can disagree with
it. The threshold is a hard step rather than a graduated band (F4, Low).

**Intent cited:** `lat.md/crops.md#Engine-authoritative settlement`,
`lat.md/marketing-channels.md#Elevator and freight`, `lat.md/events-markets.md#Markets and prices`.
**Evidence:** source-verified; no runtime probe.
