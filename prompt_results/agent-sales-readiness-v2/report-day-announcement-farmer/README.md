# Report-day-announcement farmer readiness

Lens: four fixed report days with bounded price steps should give the agent a tradable announcement effect.

Fixed evidence setup (recorded, never executed in this audit): seed `42` (the prompt suggests `--seed 1`; `42` is kept for batch consistency), ruleset `realism_v1`, canonical standard opening, horizon 365 days. Runtime is **not re-probed**.

## Overall verdict

**Fully functional** (technical support) with Low findings; **economic result not verifiable** from source alone.

- **Technical support: Fully functional.** The four report days, bounded seeded steps, Night application into both the quoted and base prices, session-default enabling, observation and the engine-quote sale chain all exist in source. The remaining findings are timing/observability/evidence polish, not a broken loop.
- **Economic result: Not verifiable from source alone.** No run was executed, so realized report-day proceeds are unproven.

## Files

- [stage-1-orientation.md](./stage-1-orientation.md)
- [stage-2-rhythm-enabling.md](./stage-2-rhythm-enabling.md)
- [stage-3-report-schedule.md](./stage-3-report-schedule.md)
- [stage-4-bounded-step.md](./stage-4-bounded-step.md)
- [stage-5-nightly-advance.md](./stage-5-nightly-advance.md)
- [stage-6-finance-path.md](./stage-6-finance-path.md)
- [stage-7-caller-price-rejection.md](./stage-7-caller-price-rejection.md)
- [stage-8-settlement-evidence.md](./stage-8-settlement-evidence.md)
- [findings-and-fixes.md](./findings-and-fixes.md)
- [verification.md](./verification.md)

## Finding summary

Critical 0 / High 0 / Medium 0 / Low 5 (F02-2, F02-5, NEW-01, RD-04, RD-05). F02-1 and F02-3 are resolved in current source; F02-4 remains invalidated and is not re-reported.
