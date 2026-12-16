# Hay windrow weather — agent-readiness audit

Lens: rain, humidity and heat during cutting and curing drive windrow drying, bale moisture,
storage spoilage and wet-bale combustion. Persona: an AI agent running one fixed-seed 365-day
season through the public tool surface (no live model provider).

**Verdict: READY-WITH-GAPS.** Cut moisture is weather-derived, the Night cure dries and spoils
windrows, baling refuses wet hay and caps combustion; but cuttable stands are narrower than the
public forage crop ids and no forage counterfactual exists.

## Stage documents

| # | Stage | Document | Headline |
|---|---|---|---|
| 1 | Orientation | [01-orientation.md](01-orientation.md) | Forage status exposes windrows, moisture bands, storage, feed budget. |
| 2 | Cut window | [02-cut-window.md](02-cut-window.md) | Cut moisture from seeded weather; caller labels ignored. |
| 3 | Night cure | [03-night-cure.md](03-night-cure.md) | Night dries windrows, rain rewets, spoilage charged. |
| 4 | Baling gate | [04-baling-gate.md](04-baling-gate.md) | Wet hay refused; provenance lot; combustion capped. |
| 5 | Outcome | [05-outcome.md](05-outcome.md) | Feed/cash/loss deltas are real; no paired lens. |

See [findings-and-fixes.md](findings-and-fixes.md).

## Evidence labels

**source-verified** = read in this checkout; **committed-artifact** = committed doc/artifact;
**runtime-probed** = executed here (none; no targeted test was indispensable);
**historical** = CHANGELOG/lat.md past change.
