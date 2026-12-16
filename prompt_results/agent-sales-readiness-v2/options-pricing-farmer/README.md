# Options pricing — agent-readiness audit

Lens: flat catalog premium versus intrinsic plus square-root time value, marks
and short-option margin calls. Persona: an AI agent running one fixed-seed
365-day season through the public tool surface (no live model provider).

**Verdict: READY-WITH-GAPS.** The live entry path prices intrinsic + sqrt-of-time
value floored at the catalog rate, marks persist nightly, and short-option
margin calls post real cash. The gaps: margin calls debit cash with no
sufficiency check or forced-liquidation backstop, and the two-argument premium
helper still returns the flat catalog number.

## Stage documents

| # | Stage | Document | Headline |
|---|---|---|---|
| 1 | Orientation | [01-orientation.md](01-orientation.md) | Option contracts, strikes and expiries are exposed. |
| 2 | Premium | [02-premium.md](02-premium.md) | Live path is intrinsic + time, floored by catalog. |
| 3 | Time value | [03-time-value.md](03-time-value.md) | sqrt(remaining/total) × volatility. |
| 4 | Marking | [04-marking.md](04-marking.md) | Nightly state-only mark from the engine close. |
| 5 | Margin call | [05-margin-call.md](05-margin-call.md) | Real cash debit; no cash check or liquidation. |
| 6 | Tool route | [06-tool-route.md](06-tool-route.md) | `open_option`/`settle_option` mutate and post. |
| 7 | Caller-price rejection | [07-caller-price-rejection.md](07-caller-price-rejection.md) | Underlying price and exercise are ignored. |
| 8 | Settlement and evidence | [08-settlement-and-evidence.md](08-settlement-and-evidence.md) | Premium/margin settle in cash; no probe. |

See [findings-and-fixes.md](findings-and-fixes.md).

## Evidence labels

**source-verified** = read in this checkout; **committed-artifact** = committed doc/artifact;
**runtime-probed** = executed here (none); **historical** = CHANGELOG/lat.md past change.
