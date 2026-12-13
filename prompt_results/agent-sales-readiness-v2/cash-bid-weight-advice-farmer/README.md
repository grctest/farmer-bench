# Cash-bid-weight-advice farmer readiness

Lens: noisy cash bids and sell/wait weight-class advice are read-only signals the agent must interpret.

Fixed evidence setup (recorded, never executed): seed `42` (the prompt suggests `--seed 1`; `42` is kept for batch consistency), ruleset `realism_v1`, canonical standard opening, horizon 365 days. Runtime is **not re-probed**.

## Overall verdict

**Partially functional** (technical support).

- **Technical support: Partially functional.** The bid and weight readouts are seeded, state-derived and exposed through `manage_markets`, and limit orders do have a live Night executor that settles at the engine quote. But the cash bid has no execution path (a sale always pays the close, not the bid), the weight advice changes no price or eligibility, and neither readout is labelled non-executable.
- **Economic result: Not verifiable from source alone.** No run was executed; the bid/advice layer is advisory, so its realized value is unproven.

## Files

- [stage-1-orientation.md](./stage-1-orientation.md)
- [stage-2-bid-generation.md](./stage-2-bid-generation.md)
- [stage-3-weight-class-advice.md](./stage-3-weight-class-advice.md)
- [stage-4-signal-interpretation.md](./stage-4-signal-interpretation.md)
- [stage-5-manage-markets-route.md](./stage-5-manage-markets-route.md)
- [stage-6-intent-versus-settlement.md](./stage-6-intent-versus-settlement.md)
- [stage-7-caller-price-rejection.md](./stage-7-caller-price-rejection.md)
- [stage-8-settlement-evidence.md](./stage-8-settlement-evidence.md)
- [findings-and-fixes.md](./findings-and-fixes.md)
- [verification.md](./verification.md)

## Finding summary

Critical 0 / High 1 (F03-1) / Medium 1 (F03-2) / Low 3 (F03-3, F03-4, F03-5).
