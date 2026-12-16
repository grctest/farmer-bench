# Price-spike event — agent-readiness audit

Lens: a seeded `price_spike` event bumps a new evening close and should change
realized sale proceeds. Persona: an AI agent running one fixed-seed 365-day
season through the public tool surface (no live model provider).

**Verdict: READY-WITH-GAPS.** The event rolls, the multiplier is bounded and
applied to the close, and the bumped close settles on sale; the gap is that the
spike is a one-day, farm-wide overlay with no crop targeting and no committed
spike-timed sale artifact.

## Stage documents

| # | Stage | Document | Headline |
|---|---|---|---|
| 1 | Orientation | [01-orientation.md](01-orientation.md) | Events and the close are readable before a sale. |
| 2 | Event rolling | [02-event-rolling.md](02-event-rolling.md) | `createEventSystem` rolls seeded events every phase; price_spike is p=0.2/yr. |
| 3 | Event magnitude | [03-event-magnitude.md](03-event-magnitude.md) | Ceiling 1.5; low severity yields about +24%. |
| 4 | Close update | [04-close-update.md](04-close-update.md) | Overlay on the unshocked base, recorded as the close. |
| 5 | Market wiring | [05-market-wiring.md](05-market-wiring.md) | `createMarketSystem` carries the bumped close to the sale path. |
| 6 | Sale decision | [06-sale-decision.md](06-sale-decision.md) | Agent reads `PRICE_SPIKE_START` and can sell in the window. |
| 7 | Caller-price rejection | [07-caller-price-rejection.md](07-caller-price-rejection.md) | Caller price cannot settle. |
| 8 | Settlement and evidence | [08-settlement-and-evidence.md](08-settlement-and-evidence.md) | Proceeds post to cash; no spike-timing artifact. |

See [findings-and-fixes.md](findings-and-fixes.md).

## Evidence labels

**source-verified** = read in this checkout; **committed-artifact** = committed doc/artifact;
**runtime-probed** = executed here (none); **historical** = CHANGELOG/lat.md past change.
