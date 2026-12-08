# Seam audit: futures margin -> Night call -> solvency

Entity: a futures position marked each Night, a maintenance floor that triggers
a margin call, and the resulting margin asset/payable reaching cash, credit and
NAV exactly once.

- Fixed evidence setup: seed 42, current ruleset, "standard diversified farm",
  365 days.
- Runtime behaviour is **not re-probed**.
- Overall verdict: **Partially functional** (original verdict -> enhanced
  verdict: Partially functional -> Partially functional; all three original
  findings re-verified, two new findings added).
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
| NEW-01 | Medium | A margin call cured by a market recovery keeps its stale deadline and can liquidate on the next breach |
| NEW-02 | Low | Legacy ornamental futures expiry removes the position without releasing its margin |

No Critical finding: `futuresSettlementEntries` is balanced on gain, loss and
loss-beyond-margin branches.

## Enhancement pass

Re-verified FMN-01/02/03 against current source (all confirmed) and added
NEW-01 (Medium) and NEW-02 (Low). Counts: 3 confirmed / 0 corrected /
0 invalidated / 0 superseded / 2 new. See
[findings-and-fixes.md](findings-and-fixes.md#enhancement-pass-summary).
