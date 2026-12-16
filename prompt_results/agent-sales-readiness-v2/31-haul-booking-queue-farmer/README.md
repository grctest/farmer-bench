# Haul booking queue — agent-readiness audit

Lens: 5,000-bushel daily slots, freight and queue wait, with missed windows hitting standing.
Persona: an AI agent running one fixed-seed 365-day season through the public tool surface (no live
model provider).

**Verdict: READY-WITH-GAPS.** Receiving capacity is enforced on both booking and hauling, destination
ranking drives the chosen buyer, queue wait prices an idle cost, and missed windows post a penalty and
cut standing. Gaps: `haul_load` does not require a prior booking, and the "queue" is a computed wait,
not a persisted backlog of unloaded trucks.

## Stage documents

| # | Stage | Document | Headline |
|---|---|---|---|
| 1 | Orientation | [01-orientation.md](01-orientation.md) | Matrix shows per-destination free capacity. |
| 2 | Daily cap | [02-daily-cap.md](02-daily-cap.md) | Per-buyer bands enforced on both tools. |
| 3 | Destination ranking | [03-destination-ranking.md](03-destination-ranking.md) | `rankHaulDestinations` picks the buyer. |
| 4 | Queue | [04-queue.md](04-queue.md) | Wait → idle cost posted; no persisted backlog. |
| 5 | Booking | [05-booking.md](05-booking.md) | Booking persists a delivery item; haul is optional. |
| 6 | Missed windows | [06-missed-windows.md](06-missed-windows.md) | Night miss posts loss and standing hit. |
| 7 | Standing | [07-standing.md](07-standing.md) | Delta feeds price/penalty next sale. |
| 8 | Settlement and evidence | [08-settlement-and-evidence.md](08-settlement-and-evidence.md) | Costs and penalties reach cash. |

See [findings-and-fixes.md](findings-and-fixes.md).

## Evidence labels

**source-verified** = read in this checkout; **committed-artifact** = committed doc/artifact;
**runtime-probed** = executed here (none; no targeted test was indispensable);
**historical** = CHANGELOG/lat.md past change.
