# Stage 8: Evidence and settlement

Does a fixed-seed 365-day year show TTL, caps, holds and ages intact, or do they reset at the boundary?

## Evidence matrix

| Property | Result | Evidence |
|---|---|---|
| Exposed | Yes | |
| Reachable | Yes | |
| Executed | Not re-probed | no dispatcher probe authorized |
| Effective | Yes for normal pauses/overdue/machine holds | absolute-day math |
| Observable | Yes | observation reports ages and status |
| Settled/durable | Yes | fields persisted on orders |
| Repeatable | Yes | |

## Evidence summary

- All live carryover callers pass the clock year, so TTL, machine hold, window checks and resume decisions use continuous absolute days.
- Bump count and machine binding persist on the order; the bump is capped.
- The fixed 365-day setup never leaves year 0, so the boundary itself is proven by source, not by the one-season probe.
- One cap is bypassed for owner-exhausted pauses (F-08-1); two off-by-one/comparator inconsistencies exist (F-08-2, F-08-5).

## Verdict

**Partially functional.** Cross-year aging and the bounded bump/hold mechanics are correctly calendar-keyed for live callers, but the paused-order TTL is reset for owner-exhausted orders and the boundary comparators are inconsistent.

## Fixed setup

Seed 42, current ruleset, "standard diversified farm", 365 days. Runtime: not re-probed.
