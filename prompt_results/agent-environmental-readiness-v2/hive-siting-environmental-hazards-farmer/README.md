# Hive-siting environmental hazards — agent-readiness audit

Lens: stock routes, water points, sprayer traffic and sensitive neighbours make some apiary
sites hazardous; siting scores plus drift exposure should decide whether to place or relocate
hives. Persona: a honey-focused beekeeper playing one fixed-seed 365-day season through the
public tool surface (no live model provider).

**Verdict: READY-WITH-GAPS.** The hazard model is live and does move colony health, forage
and honey value, but it is seam-gated, `manage_bees place` does not persist `siteKind`, the
published `driftExposureFactor` is not the factor the drift roll consumes, and no paired
hive-siting counterfactual (profit lens) exists.

## Stage documents

| # | Stage | Document | Headline |
|---|---|---|---|
| 1 | Orientation | [01-orientation.md](01-orientation.md) | Apiary status publishes siting hazard and drift exposure; site scores are also a quote tool. |
| 2 | Siting score | [02-siting-score.md](02-siting-score.md) | `assessHiveSiting` is real and calibrated; `allowed` is always true (health debit, not refusal). |
| 3 | Water and neighbours | [03-water-and-neighbours.md](03-water-and-neighbours.md) | Water-point hazard exists; nearest sensitive neighbour feeds proximity, floored at 0.2. |
| 4 | Placement and relocation | [04-placement-relocation.md](04-placement-relocation.md) | `place` leaves `siteKind` stale/absent; `reposition` writes it and charges a priced move. |
| 5 | Drift exposure | [05-drift-exposure.md](05-drift-exposure.md) | Geometry-based drift is live on active spray; the siting assessment's drift factor is unused. |
| 6 | Honey impact | [06-honey-impact.md](06-honey-impact.md) | Siting hazard cuts forage weather and colony health; honey kg and grade follow. |
| 7 | Profit | [07-profit.md](07-profit.md) | No siting profit lens; only 1-day availability proxies. |

[finding](findings-and-fixes.md) rates each gap and names the exact file/symbol fix.

## Evidence labels used in this folder

- **source-verified** — read directly in the current `src/` checkout.
- **committed-artifact** — stated by a committed document/artifact (including this prompt's
  own implementation notes); not independently re-read here.
- **runtime-probed** — an executed command/test in this session (none were run for this audit;
  no targeted test was indispensable).
- **historical** — a CHANGELOG/lat.md statement about a past change.
