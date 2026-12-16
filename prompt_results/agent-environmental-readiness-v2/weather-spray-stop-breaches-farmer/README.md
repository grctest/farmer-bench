# Weather spray-stop breaches — agent-readiness audit

Lens: rain and wind spray stops; obeying stop-spray rules mid-job and understanding breach
pricing and drift physics. Persona: an AI agent running one fixed-seed 365-day season through
the public tool surface (no live model provider).

**Verdict: READY-WITH-GAPS.** Stop rules are compared against real field weather and breaches are
priced and routed into complaints, but automatic mid-job pausing is opt-in per order, the
penalty is flat, and post-spray rain does not wash off efficacy.

## Stage documents

| # | Stage | Document | Headline |
|---|---|---|---|
| 1 | Orientation | [01-orientation.md](01-orientation.md) | Label readout and stop rules are visible. |
| 2 | Stop rules | [02-stop-rules.md](02-stop-rules.md) | `sprayStopBreach` compares seeded wind/rain to cutoffs. |
| 3 | Breach pricing | [03-breach-pricing.md](03-breach-pricing.md) | Violation + drift complaint + rebook hours. |
| 4 | Drift term | [04-drift-term.md](04-drift-term.md) | Ticket precision scales complaint probability. |
| 5 | Job wiring | [05-job-wiring.md](05-job-wiring.md) | Priced at completion; strict pause is opt-in. |
| 6 | Rainfast | [06-rainfast.md](06-rainfast.md) | Gates at booking/re-entry, not post-spray washoff. |
| 7 | Profit | [07-profit.md](07-profit.md) | No paired stop-vs-continue lens. |

See [findings-and-fixes.md](findings-and-fixes.md).

## Evidence labels

**source-verified** = read in this checkout; **committed-artifact** = committed doc/artifact;
**runtime-probed** = executed here (none; no targeted test was indispensable);
**historical** = CHANGELOG/lat.md past change.
