# Supply-shock-pricing farmer - agent sales readiness audit

Lens: input-side supply shocks re-quoting fuel and fertilizer, with output-commodity
shocks possibly absent. Fixed evidence setup: seed 42, current ruleset, opening
scenario "standard diversified farm", horizon 365 days. Runtime behaviour is
**not re-probed** (no dispatcher probe authorized); all claims are source-verified
or committed-artifact.

## Overall verdict

**Partially functional.**

- Technical result: the input-side shock loop is genuinely wired - the shock
  system runs every tick, seeded draws create records, quotes and purchases apply
  the price multiplier and rationing, and rationed deliveries are refunded. The
  loop is exposed, reachable, executed and observable for *inputs*.
- Economic result: there is no output-commodity shock anywhere. Every catalog
  shock is input/infrastructure (`shocks.json`), the record category union has no
  crop/output member, and the read context explicitly reports
  `salePriceEffect: 'none'`. A shock therefore cannot re-quote a *sale* price;
  the agent's only shock edge is avoiding higher input cost. The named
  "suspected dead seam" is confirmed as a design limit, not a wiring bug.

## Files

- [stage-1-orientation.md](stage-1-orientation.md)
- [stage-2-shock-rolling.md](stage-2-shock-rolling.md)
- [stage-3-shock-record.md](stage-3-shock-record.md)
- [stage-4-price-multiplier.md](stage-4-price-multiplier.md)
- [stage-5-rationing.md](stage-5-rationing.md)
- [stage-6-input-market-wiring.md](stage-6-input-market-wiring.md)
- [stage-7-caller-price-rejection.md](stage-7-caller-price-rejection.md)
- [stage-8-settlement-and-evidence.md](stage-8-settlement-and-evidence.md)
- [findings-and-fixes.md](findings-and-fixes.md)
- [verification.md](verification.md)

## Enhancement pass

Verdict re-derived from current source: **Partially functional -> Partially functional**
(unchanged; all five original findings reproduced).

Counts: 5 confirmed / 0 corrected / 0 invalidated / 1 new (Low 1).
Runtime behaviour was **not re-probed**; every claim remains source-verified.
