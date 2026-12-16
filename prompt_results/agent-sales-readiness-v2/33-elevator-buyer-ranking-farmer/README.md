# Elevator buyer ranking — agent-readiness audit

Lens: offers ranked by net revenue with engine-derived basis, while competitor occupancy may not
touch the queue or price. Persona: an AI agent running one fixed-seed 365-day season through the
public tool surface (no live model provider).

**Verdict: READY-WITH-GAPS.** The ranking is live and net-revenue ordered, basis is engine-derived
and caller values are ignored, and rival occupancy really lengthens the queue. But occupancy never
moves the quoted basis, and the ranking has no standalone dispatcher action.

## Stage documents

| # | Stage | Document | Headline |
|---|---|---|---|
| 1 | Orientation | [01-orientation.md](01-orientation.md) | Matrix shows per-buyer offers and terms. |
| 2 | Alternatives | [02-alternatives.md](02-alternatives.md) | `elevatorBuyerAlternatives` ranks net revenue. |
| 3 | Basis rejection | [03-basis-rejection.md](03-basis-rejection.md) | Caller basis/premium are ignored. |
| 4 | Competitor occupancy | [04-competitor-occupancy.md](04-competitor-occupancy.md) | Rivals fill slots → longer queue, not price. |
| 5 | Queue interaction | [05-queue-interaction.md](05-queue-interaction.md) | Queue term changes busy-vs-idle ranking. |
| 6 | Rank tool | [06-rank-tool.md](06-rank-tool.md) | No standalone tool; used by haul/sale. |
| 7 | Realized buyer | [07-realized-buyer.md](07-realized-buyer.md) | Haul uses the top offer; cash from realized price. |
| 8 | Settlement and evidence | [08-settlement-and-evidence.md](08-settlement-and-evidence.md) | Ranking changes cash; no paired lens. |

See [findings-and-fixes.md](findings-and-fixes.md).

## Evidence labels

**source-verified** = read in this checkout; **committed-artifact** = committed doc/artifact;
**runtime-probed** = executed here (none; no targeted test was indispensable);
**historical** = CHANGELOG/lat.md past change.
