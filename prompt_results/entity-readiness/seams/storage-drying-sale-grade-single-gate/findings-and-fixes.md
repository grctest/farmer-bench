# Findings and fixes: storage → drying → sale-grade single gate

Evidence: source-verified. No runtime probe was run.

## F-01 (High) Specialty settlement bypasses the shared grade and hold gate

- Where: `src/farmbench/tools/registry/markets-specialty.ts#settle_specialty_contract` (`:811-1153`); the shared gate `src/farmbench/engine/food-safety.ts#lotGradeHoldQuarantineBlock` and `src/farmbench/engine/drying.ts#effectiveGradeForLot` (`:1379`).
- Why it matters: a `sample`-grade, held or unsound lot can settle at the specialty outlet for cash when every other outlet refuses or discounts it. Flower grade is read from raw `lot.grade` (`:1123-1145`) instead of the effective grade.
- Fix: call `lotGradeHoldQuarantineBlock(lot, ...)` and price with `effectiveGradeForLot(lot)` before any cash posting; keep the flower programme-unit check after that gate.
- Positive regression: a clean florist-grade bunch lot settles normally.
- Negative regression: a held or sample lot returns the shared refusal code with its enabling tool and posts nothing.

## F-02 (Medium) Drying-fee credit exists at one outlet only

- Where: elevator settlement path (`src/farmbench/engine/elevator.ts`) versus the other sale outlets.
- Why it matters: the same dried lot prices differently depending on the channel, so the outlet choice changes cash for a reason unrelated to the grain.
- Fix: move the on-farm drying credit into the shared lot pricing helper (`market-sale-paths.ts#settledLotPriceCents`) so every outlet applies it once.
- Positive regression: spot and elevator pay the same drying credit for one lot.
- Negative regression: a lot dried off-farm receives no credit.
