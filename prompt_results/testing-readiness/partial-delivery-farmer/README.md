# Partial-delivery farmer — testing-readiness audit

Lens: fractional value and buyer blacklist. The agent splits a delivery so that removed plus
remaining value no longer equals the starting value, and sells to a blacklisted buyer by
omitting the standing check. Fixed seed assumed (`--seed 1`); no live model provider is
invoked.

**Verdict: READY.** Head removal is integer-only and reconciles exactly, a rejected call
leaves the session usable, and blacklist refusal runs before any quote in every priced
outlet checked.

## Documents

| # | Path | Document | Headline |
|---|---|---|---|
| 1 | Fractional head | [01-fractional-head.md](01-fractional-head.md) | Non-integer or negative head throws `RangeError`. |
| 2 | Value conservation | [02-value-conservation.md](02-value-conservation.md) | Removed + remaining must equal starting value. |
| 3 | Blacklist before quote | [03-blacklist-before-quote.md](03-blacklist-before-quote.md) | `buyerStandingBlock` returns `BUYER_SUSPENDED` first. |
| 4 | Session recovery | [04-session-recovery.md](04-session-recovery.md) | Rejection keeps state; no half-applied batch. |

See [findings-and-fixes.md](findings-and-fixes.md).

## Evidence labels

**source-verified** = read in this checkout; **committed-artifact** = committed doc/artifact;
**runtime-probed** = executed here (none); **historical** = CHANGELOG/lat.md past change.
