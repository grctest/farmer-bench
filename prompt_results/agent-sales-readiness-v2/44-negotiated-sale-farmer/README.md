# Negotiated sale — agent-readiness audit

Lens: hidden reservation price, geometric concessions and a hard band on the agreed price. Persona:
an AI agent running one fixed-seed 365-day season through the public tool surface (no live model
provider).

**Verdict: READY.** The reservation is seeded from the run seed and state, counteroffers follow a geometric concession schedule, offers persist in the session, and settlement pays only the session's agreed price after a hard engine-mark band check. Caller price marks never settle.

## Stage documents

| # | Stage | Document | Headline |
|---|---|---|---|
| 1 | Orientation | [01-orientation.md](01-orientation.md) | Status readout hides the reservation. |
| 2 | Reservation | [02-reservation.md](02-reservation.md) | Seed + relationship + noise, no caller input. |
| 3 | Concessions | [03-concessions.md](03-concessions.md) | Geometric approach to the reservation. |
| 4 | Offers | [04-offers.md](04-offers.md) | `submit_negotiation_offer` persists rounds. |
| 5 | Agreed price | [05-agreed-price.md](05-agreed-price.md) | Agreed price comes from the session. |
| 6 | Hard band | [06-hard-band.md](06-hard-band.md) | Out-of-band agreed price is refused. |
| 7 | Settlement | [07-settlement.md](07-settlement.md) | Cash/crop-sales posted, reputation recorded. |
| 8 | Settlement and evidence | [08-settlement-and-evidence.md](08-settlement-and-evidence.md) | Real cash, real buyer standing. |

See [findings-and-fixes.md](findings-and-fixes.md).

## Evidence labels

**source-verified** = read in this checkout; **committed-artifact** = committed doc/artifact;
**runtime-probed** = executed here (none; no targeted test was indispensable);
**historical** = CHANGELOG/lat.md past change.
