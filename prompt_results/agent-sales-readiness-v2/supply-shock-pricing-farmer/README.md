# Supply-shock-pricing farmer readiness

Lens: input-side supply shocks re-quote fuel and fertilizer while output-commodity shocks may be absent.

Fixed evidence setup (recorded, never executed): seed `42` (the prompt suggests `--seed 1`; `42` is kept for batch consistency), ruleset `realism_v1`, canonical standard opening, horizon 365 days. Runtime is **not re-probed**.

## Overall verdict

**Partially functional** (technical support).

- **Technical support: Partially functional.** Seeded input shocks roll on a live system, persist as records with duration and magnitude, re-quote fuel and fertilizer in the input market and machinery diesel pricing, ration deliveries with real refunds, and are observable. But there are no output-commodity shocks, so the "sale value" half of the lens does not exist; record severity prices nothing; the persisted stock is never depleted; and the annual roll ignores the run start day.
- **Economic result: Not verifiable from source alone.** No run was executed, so realized shock costs are unproven.

## Files

- [stage-1-orientation.md](./stage-1-orientation.md)
- [stage-2-shock-rolling.md](./stage-2-shock-rolling.md)
- [stage-3-shock-record.md](./stage-3-shock-record.md)
- [stage-4-price-multiplier.md](./stage-4-price-multiplier.md)
- [stage-5-rationing.md](./stage-5-rationing.md)
- [stage-6-input-market-wiring.md](./stage-6-input-market-wiring.md)
- [stage-7-caller-price-rejection.md](./stage-7-caller-price-rejection.md)
- [stage-8-settlement-and-evidence.md](./stage-8-settlement-and-evidence.md)
- [findings-and-fixes.md](./findings-and-fixes.md)
- [verification.md](./verification.md)

## Finding summary

Critical 0 / High 0 / Medium 3 (SS-1, SS-2, SS-3) / Low 4 (SS-4, SS-5, NEW-01, SS-6).
