# Futures curve — agent-readiness audit

Lens: every futures entry quotes an expiry-specific term structure, but carry
value must still reach a realized sale. Persona: an AI agent running one
fixed-seed 365-day season through the public tool surface (no live model
provider).

**Verdict: READY-WITH-GAPS.** Entry, marks and settlement all share one
expiry-aware quote (`futuresQuoteCents` + carry + seasonal ratio), so a deferred
contract really prices differently from spot. The gaps: there is no atomic roll
action and no expiry-aware futures fee (`CONTRACT_FEE_BANDS` governs marketing
contracts, not exchange trades).

## Stage documents

| # | Stage | Document | Headline |
|---|---|---|---|
| 1 | Orientation | [01-orientation.md](01-orientation.md) | `get_futures_curve` publishes per-expiry quotes. |
| 2 | Entry price | [02-entry-price.md](02-entry-price.md) | `buy_futures` prices the expiry quote, not spot. |
| 3 | Position fields | [03-position-fields.md](03-position-fields.md) | Expiry is stored and read at settlement. |
| 4 | Deferred quote | [04-deferred-quote.md](04-deferred-quote.md) | Seasonal ratio plus 0.6 bps/day carry. |
| 5 | Fee bands | [05-fee-bands.md](05-fee-bands.md) | Flat 1 bp exchange fee; no expiry-aware fee. |
| 6 | Roll and carry | [06-roll-and-carry.md](06-roll-and-carry.md) | Carry is realizable by shorting the deferred; roll is two calls. |
| 7 | Caller-price rejection | [07-caller-price-rejection.md](07-caller-price-rejection.md) | No caller curve price is accepted. |
| 8 | Settlement and evidence | [08-settlement-and-evidence.md](08-settlement-and-evidence.md) | Carry settles in cash; no committed probe. |

See [findings-and-fixes.md](findings-and-fixes.md).

## Evidence labels

**source-verified** = read in this checkout; **committed-artifact** = committed doc/artifact;
**runtime-probed** = executed here (none); **historical** = CHANGELOG/lat.md past change.
