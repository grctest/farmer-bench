# Seasonal-price-path farmer readiness

Lens: seeded mean-reverting seasonal price path with pre-harvest and harvest pulses determines when a sale pays.

Fixed evidence setup (recorded, never executed in this audit): seed `42` (the prompt suggests `--seed 1`; `42` is kept for consistency with the batch), ruleset `realism_v1`, canonical standard opening, horizon 365 days. Runtime is **not re-probed** - no dispatcher probe or model provider was run.

## Overall verdict

**Partially functional** (technical support).

- **Technical support: Partially functional.** The seeded path, seasonal pulses, evening close, live system wiring, engine-priced sale and caller-price rejection all exist in source. The gaps are uncalibrated seasonal/volatility literals with no catalog provenance (F01-1), no derived seasonal readout on the price tool (F01-3), a silent zero on unit mismatch (F01-4), a settlement quote that does not fail closed on a booked-unit mismatch (NEW-01), and a quote-unit derivation that ignores catalog cwt/t units for root crops (F01-5).
- **Economic result: Not verifiable from source alone.** No run was executed, so realized seed-42 prices and proceeds are unproven; the committed reference year is unprofitable on all three seeds and says nothing about this lens.

## Files

- [stage-1-orientation.md](./stage-1-orientation.md)
- [stage-2-seeded-daily-path.md](./stage-2-seeded-daily-path.md)
- [stage-3-seasonal-factor.md](./stage-3-seasonal-factor.md)
- [stage-4-price-profile-state.md](./stage-4-price-profile-state.md)
- [stage-5-market-system-wiring.md](./stage-5-market-system-wiring.md)
- [stage-6-timing-decision.md](./stage-6-timing-decision.md)
- [stage-7-caller-price-rejection.md](./stage-7-caller-price-rejection.md)
- [stage-8-settlement-evidence.md](./stage-8-settlement-evidence.md)
- [findings-and-fixes.md](./findings-and-fixes.md)
- [verification.md](./verification.md)

## Finding summary

Critical 0 / High 0 / Medium 2 (F01-1, NEW-01) / Low 3 (F01-3, F01-4, F01-5). F01-2 is resolved in current source and not re-reported.
