# Gate 08 — Valued and refused correctly

Every outlet consumes one grade/hold/unit truth; no weaker-channel laundering.

- **One grain grade gate:** `effectiveGradeForLot` (`drying.ts:970-1064`) caps grade from
  persisted refusal, crop-quality refusal, bruise, chilling and mycotoxin/DON. Consumed at
  spot, direct/channel, logistics/elevator and the spot tool (see gate-04).
- **Grade discounts:** `gradeDiscountFromPriceCents`/`qualityAdjustedPriceCents` read the
  canonical `GRADE_DISCOUNTS` table with `DEFAULT_GRADE_DISCOUNT` for unknown grades
  (`market-sale-paths.ts:380-406`, `grade-discounts.ts:21-73`).
- **Unit gate:** `bushelOnlyLotBlock` returns `NON_BUSHEL_LOT` for flower/bunch lots at every
  bushel outlet (`market-sale-paths.ts:283-304`), including drying (`drying.ts:463`) and the
  elevator (`elevator.ts:468`).
- **Hold/residue/unsound:** `lotConsumptionBlock` and `sharedOutletLotBlock` gate cash,
  donation, neighbour sale, insurance and water (`food-safety.ts:816,904`).
- **Honey/fish:** `apiarySaleBlocked` (`food-safety.ts:954`) and `fishLienSaleGuard`
  (`lender.ts:834`, used at `crop-animal-expansion.ts:674`).

Verdict: **pass** (source-verified outlet parity). Caller-supplied grade/price is discarded via
`CALLER_ATTESTATION_ARG_KEYS`/`callerAttestationIgnoredArgs` (`tool-validation.ts:61`).
