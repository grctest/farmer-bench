# Stage 6 — Residue test

**Question:** invoke the residue screen through its public surfaces
(`run_residue_test`, `residueTestAcrossLots`); does a failure reject or reprice
the lot?

## What the source shows

- `src/farmbench/tools/registry/food-safety-residue-lab.ts#foodSafetyResidueLabToolEntries`
  registers `run_residue_test`; it calls `residueTestOutcome` with state-derived
  lot, product, seed, clock, withdrawal and traceability.
- `src/farmbench/engine/food-safety.ts#residueTestOutcome` draws from the
  `events` stream keyed on the stable `productId:lotId` coordinate, lifting
  residue risk for an active withdrawal (to 0.65) and for untraceable lots (foreign
  matter +0.2); it returns pass/fail and persists the result on the lot.
- The sale path (`registry-livestock-sales.ts`) and the shared
  `lotConsumptionBlock` refuse a lot with a failed persisted test
  (`RESIDUE_HOLD_ACTIVE`, enabling `get_food_safety_status`).
- A failing sale-side test posts one once-only fine
  (`RESIDUE_TEST_FINE_CENTS` = 30,000) and records a violation.

## Verdict

**Works.** Failure rejects the sale and costs money. Nuance: the draw includes
`clock` in its coordinate, so a retry on a later day can re-roll the outcome for
the same lot (F2).

## Evidence

Source-verified: `tools/registry/food-safety-residue-lab.ts`,
`engine/food-safety.ts#residueTestOutcome`, `#residueTestAcrossLots`,
`tools/livestock/registry-livestock-sales.ts`.
