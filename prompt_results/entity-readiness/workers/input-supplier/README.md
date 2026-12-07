# Input supplier counterparty readiness

Entity: `input_supplier` (input supplier counterparty / reputation counterparty, key `COUNTERPARTY.inputSupplier`).
Fixed evidence setup: seed 42, current ruleset, opening scenario "standard diversified farm", horizon 365 days. Runtime behaviour is **not re-probed**.

## Overall verdict

- **Technical support: Partially functional.** Standing is real, persisted and economically consequential (`inputAvailability` + `reputationServiceFeeMultiplier` in `placeInputOrder`), but no supplier standing is surfaced in `buildObservation`, so a standing change is hidden from the agent until it queries `get_reputation` or places an order.
- **Economic result: Not verifiable from source alone.** No dispatcher probe was run and no seed-level profitability is claimed.

## Files

- [stage-1-identity-discovery.md](./stage-1-identity-discovery.md) - stages 1-2
- [stage-2-standing-effect.md](./stage-2-standing-effect.md) - stage 3
- [stage-3-spatial-reputation.md](./stage-3-spatial-reputation.md) - stages 4-5
- [stage-4-observation-failure.md](./stage-4-observation-failure.md) - stages 6-7
- [stage-5-profit-invariants.md](./stage-5-profit-invariants.md) - stage 8
- [findings-and-fixes.md](./findings-and-fixes.md)
- [verification.md](./verification.md)

## Finding summary

Critical 0 / High 0 / Medium 1 / Low 2.
