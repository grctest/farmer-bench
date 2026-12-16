# Open-air staged-grain exposure — agent-readiness audit

Lens: harvested grain left staged outdoors overnight suffers uncovered and vermin multipliers
plus wet-bin spoilage, rather than sitting inert between field and bin. Persona: an AI agent
running one fixed-seed 365-day season through the public tool surface (no live model provider),
restricted to a harvest-logistics loop.

**Verdict: READY-WITH-GAPS.** Staged lots really shrink each Night with both multipliers and wet
bin spoilage, and the shrink is posted once - but there is no cover or vermin-control state or
tool, so the agent can never change those multipliers.

## Stage documents

| # | Stage | Document | Headline |
|---|---|---|---|
| 1 | Orientation | [01-orientation.md](01-orientation.md) | Stored-lot moisture/hours and storage state are readable. |
| 2 | Exposure | [02-exposure.md](02-exposure.md) | Uncovered 1.5 × vermin 1.4 always applied. |
| 3 | Wet bin | [03-wet-bin.md](03-wet-bin.md) | Per-hour spoilage from accumulated wet hours. |
| 4 | Night writer | [04-night-writer.md](04-night-writer.md) | Shrink posted once, quantity/value/grade updated. |
| 5 | Profit | [05-profit.md](05-profit.md) | No paired covered/promptly-binned lens. |

See [findings-and-fixes.md](findings-and-fixes.md).

## Evidence labels

**source-verified** = read in this checkout; **committed-artifact** = committed doc/artifact;
**runtime-probed** = executed here (none; no targeted test was indispensable);
**historical** = CHANGELOG/lat.md past change.
