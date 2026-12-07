# Seam audit: futures margin -> Night call -> solvency

Entity: a futures position marked each Night, a maintenance floor that triggers
a margin call, and the resulting margin asset/payable reaching cash, credit and
NAV exactly once.

- Fixed evidence setup: seed 42, current ruleset, "standard diversified farm",
  365 days.
- Runtime behaviour is **not re-probed**.
- Overall verdict: **Partially functional**.
- Technical support result: entry price, mark and floor are engine-derived; the
  Night order settles expiry before marking before enforcement, and settlement
  entries balance. The cure deadline does not handle the year boundary, and the
  top-up has no idempotency key.
- Economic result: NAV counts posted margin once, and losses beyond margin
  become a payable rather than minted cash.

## Files

- [stage-1-position-authority.md](stage-1-position-authority.md)
- [stage-2-night-mark.md](stage-2-night-mark.md)
- [stage-3-floor.md](stage-3-floor.md)
- [stage-4-top-up.md](stage-4-top-up.md)
- [stage-5-solvency-nav.md](stage-5-solvency-nav.md)
- [findings-and-fixes.md](findings-and-fixes.md)
- [verification.md](verification.md)

## Finding summary

| id | severity | title |
| --- | --- | --- |
| FMN-01 | Medium | Margin-call cure deadline can cross the year boundary and liquidate early |
| FMN-02 | Low | `deposit_futures_margin` has no idempotency key |
| FMN-03 | Low | The NAV `margin` bucket includes option margin under a futures label |

No Critical finding: `futuresSettlementEntries` is balanced on gain, loss and
loss-beyond-margin branches.
