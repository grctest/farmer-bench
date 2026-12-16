# Macro coupling — agent-readiness audit

Lens: beta pass-through from commodity prices into input quotes, with a
hard-coded zero energy leg. Persona: an AI agent running one fixed-seed 365-day
season through the public tool surface (no live model provider).

**Verdict: READY-WITH-GAPS.** The commodity leg is live: corn's deviation from
its profile base scales every indexed input quote through published betas on
both the read and order paths. The energy leg is inert: `energyMovePct` is
hard-coded to 0 everywhere, so diesel's 0.6 energy beta never prices, and the
FSA calibrated reference table is not the baseline the coupling uses.

## Stage documents

| # | Stage | Document | Headline |
|---|---|---|---|
| 1 | Orientation | [01-orientation.md](01-orientation.md) | Commodity close and input quotes are readable together. |
| 2 | Beta table | [02-beta-table.md](02-beta-table.md) | Four real betas; energy leg never receives a move. |
| 3 | Reference move | [03-reference-move.md](03-reference-move.md) | Corn evening close vs profile base, in percent. |
| 4 | Adjusted quote | [04-adjusted-quote.md](04-adjusted-quote.md) | Beta applied to the supplier quote on read and order. |
| 5 | Calibration | [05-calibration.md](05-calibration.md) | FSA reference table serves programs, not this coupling. |
| 6 | Live wiring | [06-live-wiring.md](06-live-wiring.md) | `placeInputOrder` and the quote tool both call it. |
| 7 | Caller-price rejection | [07-caller-price-rejection.md](07-caller-price-rejection.md) | No caller macro move or price settles. |
| 8 | Settlement and evidence | [08-settlement-and-evidence.md](08-settlement-and-evidence.md) | Adjusted cost hits cash; no pass-through artifact. |

See [findings-and-fixes.md](findings-and-fixes.md).

## Evidence labels

**source-verified** = read in this checkout; **committed-artifact** = committed doc/artifact;
**runtime-probed** = executed here (none); **historical** = CHANGELOG/lat.md past change.
