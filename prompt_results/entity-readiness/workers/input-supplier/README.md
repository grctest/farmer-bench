# Input supplier counterparty readiness

Entity: `input_supplier` (input supplier counterparty / reputation counterparty, key `COUNTERPARTY.inputSupplier`).
Fixed evidence setup: seed 42, current ruleset, opening scenario "standard diversified farm", horizon 365 days. Runtime behaviour is **not re-probed**.

## Overall verdict

- **Overall verdict:** Partially functional -> Partially functional (unchanged; one finding corrected, one High finding added).
- **Technical support: Partially functional.** Standing is real, persisted and economically consequential (`inputAvailability` + `reputationServiceFeeMultiplier` in `placeInputOrder`), but no supplier standing is surfaced in `buildObservation`, so a standing change is hidden from the agent until it queries `get_reputation` or places an order.
  - **Enhancement pass correction:** the claim that standing is hidden is wrong. The generic reputation tail lists every counterparty score/band, including `input_supplier` and `input_supplier:<id>` (`src/farmbench/engine/observe-views.ts:3699-3708`, spread at `src/farmbench/engine/observe.ts:3426`). INS-01 is therefore corrected from Medium to Low (only a supplier-specific view and next-tool hint are missing).
- **Economic result: Not verifiable from source alone.** No dispatcher probe was run and no seed-level profitability is claimed.

**Enhancement pass:** 2 confirmed / 1 corrected / 0 invalidated / 1 new. The new finding NEW-01 (High) is a standing mint: a non-seed order of 50,000c or more credits +2 standing, and cancelling it refunds the cash in full but docks only -1 (`src/farmbench/engine/input-market.ts:419-422,453-474,976-994`; `src/farmbench/engine/input-supplier-standing.ts:33-39`).

## Files

- [stage-1-identity-discovery.md](./stage-1-identity-discovery.md) - stages 1-2
- [stage-2-standing-effect.md](./stage-2-standing-effect.md) - stage 3
- [stage-3-spatial-reputation.md](./stage-3-spatial-reputation.md) - stages 4-5
- [stage-4-observation-failure.md](./stage-4-observation-failure.md) - stages 6-7
- [stage-5-profit-invariants.md](./stage-5-profit-invariants.md) - stage 8
- [findings-and-fixes.md](./findings-and-fixes.md)
- [verification.md](./verification.md)

## Finding summary

Original: Critical 0 / High 0 / Medium 1 / Low 2. Enhanced: Critical 0 / High 1 / Medium 0 / Low 3.
