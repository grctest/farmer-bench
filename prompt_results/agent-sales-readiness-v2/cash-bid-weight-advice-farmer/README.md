# Cash-bid-weight-advice farmer audit

Entity: an AI agent playing a full 365-day FarmBench season whose only edge is
interpreting noisy cash bids and sell/wait weight-class advice into sales.

Fixed evidence setup: seed `42`, current ruleset, opening scenario "standard
diversified farm", horizon 365 days. Runtime behaviour is **not re-probed**.

## Overall verdict

**Partially functional.** (Enhancement pass: Partially functional -> Partially functional, unchanged.)

- Technical result: `manage_markets action=bid` and `action=weight` both exist,
  return real seeded data (`cashBidCents`, `weightClassAdvice`), and a bid for a
  named lot returns a settleable quote plus the `sell_spot` enabling tool. The
  suspected "no executor for limit orders" premise is **false**:
  `settleLimitOrdersNight` fills at the engine quote and posts cash.
- Economic result: weak for the *bid/advice signal layer itself*. The noisy
  cash bid is advisory only and is never the price at which anything settles;
  `sell_spot` settles at the engine close. Weight advice has no price channel.
  So an agent that "follows the signal" is not paid the signal.

## Enhancement pass

Re-verified against current source (no runtime probe): 5 original findings -> 4 confirmed, 1 corrected, 0 invalidated, 0 new. F03-4 is corrected for incomplete scope: the same year-less RNG coordinate is also used by `reportStepBps`, which moves the real market close, not just the advisory bid. Verdict unchanged.

## Files

- [stage-1-orientation.md](stage-1-orientation.md)
- [stage-2-bid-generation.md](stage-2-bid-generation.md)
- [stage-3-weight-class-advice.md](stage-3-weight-class-advice.md)
- [stage-4-signal-interpretation.md](stage-4-signal-interpretation.md)
- [stage-5-manage-markets-route.md](stage-5-manage-markets-route.md)
- [stage-6-intent-versus-settlement.md](stage-6-intent-versus-settlement.md)
- [stage-7-caller-price-rejection.md](stage-7-caller-price-rejection.md)
- [stage-8-settlement-evidence.md](stage-8-settlement-evidence.md)
- [findings-and-fixes.md](findings-and-fixes.md)
- [verification.md](verification.md)

## Design docs consulted

`lat.md/events-markets.md`, `lat.md/tool-catalog.md`,
`lat.md/cli-and-operations.md`, `README.md`.
