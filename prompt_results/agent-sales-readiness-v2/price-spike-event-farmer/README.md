# Price-spike-event farmer readiness

Lens: a seeded `price_spike` event bumps a new evening close and should change realized sale proceeds.

Fixed evidence setup (recorded, never executed): seed `42` (the prompt suggests `--seed 1`; `42` is kept for batch consistency), ruleset `realism_v1`, canonical standard opening, horizon 365 days. Runtime is **not re-probed**.

## Overall verdict

**Partially functional** (technical support).

- **Technical support: Partially functional.** The event system rolls and arms `price_spike`, the market system applies a bounded multiplier to the live quote, sales read that quote, and the spike now lasts four ticks, so an armed spike spans the evening `sell_spot` window. However the bump is an unpersisted overlay that outlives the event, the reachable magnitude (1.32x) never approaches the 1.5 ceiling and ignores a campaign's severity, the overlay contaminates the recorded close history, and the end notice claims prices return immediately when they do not.
- **Economic result: Not verifiable from source alone.** No run was executed, so realized spike proceeds are unproven.

## Files

- [stage-1-orientation.md](./stage-1-orientation.md)
- [stage-2-event-rolling.md](./stage-2-event-rolling.md)
- [stage-3-event-magnitude.md](./stage-3-event-magnitude.md)
- [stage-4-close-update.md](./stage-4-close-update.md)
- [stage-5-market-wiring.md](./stage-5-market-wiring.md)
- [stage-6-sale-decision.md](./stage-6-sale-decision.md)
- [stage-7-caller-price-rejection.md](./stage-7-caller-price-rejection.md)
- [stage-8-settlement-evidence.md](./stage-8-settlement-evidence.md)
- [findings-and-fixes.md](./findings-and-fixes.md)
- [verification.md](./verification.md)

## Finding summary

Critical 0 / High 0 / Medium 2 (F04-2, F04-3) / Low 2 (F04-5, PS-04). F04-1 (one-tick window) and F04-4 (phase-guarded notice) are resolved in current source and not re-reported.
