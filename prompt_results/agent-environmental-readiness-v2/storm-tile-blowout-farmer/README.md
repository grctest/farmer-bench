# Storm tile blowout — agent-readiness audit

Lens: storm-driven tile blowouts and erosion; keeping drainage capacity intact when wind and
heavy rain hit. Persona: an AI agent running one fixed-seed 365-day season through the public
tool surface (no live model provider).

**Verdict: READY-WITH-GAPS.** Storm-linked blowout probability, capacity loss, repair and
sediment debit are live and reachable from the agronomy Night loop, but repair never restores
the waterway and a queued repair order can still charge after a direct repair.

## Stage documents

| # | Stage | Document | Headline |
|---|---|---|---|
| 1 | Orientation | [01-orientation.md](01-orientation.md) | Drainage status exposes condition, capacity, blowout odds. |
| 2 | Storm signal | [02-storm-signal.md](02-storm-signal.md) | Rain, wind, slope, condition, outlet feed the probability. |
| 3 | Blowout | [03-blowout.md](03-blowout.md) | `applyTileBlowout` cuts tile 40%, waterway 30%. |
| 4 | Repair | [04-repair.md](04-repair.md) | `repairTileBlowout` restores tile ≥0.9, not the waterway. |
| 5 | Nightly wiring | [05-nightly-wiring.md](05-nightly-wiring.md) | Rolled on the weather stream in the agronomy tick; order queued. |
| 6 | Sediment | [06-sediment.md](06-sediment.md) | Conveyance-aware sediment feeds nightly soil loss. |
| 7 | Profit | [07-profit.md](07-profit.md) | No paired drainage-repair lens. |

See [findings-and-fixes.md](findings-and-fixes.md).

## Evidence labels

**source-verified** = read in this checkout; **committed-artifact** = committed doc/artifact;
**runtime-probed** = executed here (none; no targeted test was indispensable);
**historical** = CHANGELOG/lat.md past change.
