# Grain-bin dust fire — agent-readiness audit

Lens: hot humid grain and bin dust-fire or mycotoxin risk; cooling and drying grain so bins
stay safe. Persona: an AI agent running one fixed-seed 365-day season through the public tool
surface (no live model provider).

**Verdict: READY-WITH-GAPS.** The risk index, hard entry gate, priced loss and spoilage are
live; the dust-fire loss is reachable only by an agent-chosen entry, and the oxygen probe has
no writer.

## Stage documents

| # | Stage | Document | Headline |
|---|---|---|---|
| 1 | Orientation | [01-orientation.md](01-orientation.md) | Storage and bin-safety reads expose moisture, temp, risk. |
| 2 | Risk score | [02-risk-score.md](02-risk-score.md) | `binDustFireRisk` composes mycotoxin index × humidity. |
| 3 | Entry gating | [03-entry-gating.md](03-entry-gating.md) | `binEntryAllowed` blocks on O2, crust, harness, observer. |
| 4 | Dust-fire loss | [04-dust-fire-loss.md](04-dust-fire-loss.md) | Above 60, 10% value + a quantity share, ledger-posted. |
| 5 | Mycotoxin and spoilage | [05-mycotoxin-and-spoilage.md](05-mycotoxin-and-spoilage.md) | Wet-bin spoilage per hour; sample-grade threshold. |
| 6 | Settlement | [06-settlement.md](06-settlement.md) | Smoke damage and discounts reach the lot and outlets. |
| 7 | Profit | [07-profit.md](07-profit.md) | No paired bin-safety lens. |

See [findings-and-fixes.md](findings-and-fixes.md).

## Evidence labels

**source-verified** = read in this checkout; **committed-artifact** = committed doc/artifact;
**runtime-probed** = executed here (none; no targeted test was indispensable);
**historical** = CHANGELOG/lat.md past change.
