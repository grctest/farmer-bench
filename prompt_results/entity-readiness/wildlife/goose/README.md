# Goose pressure — FarmBench individual-entity audit

Audit of the single vertebrate pressure `goose` (Geese: peak day 120, spread 90, active days 0–150, 0.03 damage/animal-day) for prompt `prompts/plan-prompt/wildlife-02-goose.md`.

Audit date: 2026-12-29. Evidence is re-derived from current `src/` and `lat.md/` only. No `bun test`, full check chain or live model provider was run. No fixed-seed public-dispatcher probe was executed (no explicit operator authorization), so all runtime success remains unverified.

## Verdict

**Partially functional.**

- **Technical support — partially supported (source-verified).** The three public tools (`scout_wildlife`, `install_wildlife_control`, `get_wildlife_status`), the seeded seasonal draw, the control cost/decay/cap surface, the `wildlifeFieldFactor` → `fieldPestQuality` damage path into biological yield, the observation/alerts and the invariants all exist in current source. Two gates fail: (a) the status/payback surface falls back to hidden seeded pressure when a sighting is stale or absent and publishes an exact `fieldDamageFactor` (WLD-GOOSE-02); (b) the economic threshold/payback arithmetic is detached from the per-day damage path (WLD-GOOSE-01). Runtime execution was not probed.
- **Economic result — not viable (source-derived arithmetic).** At goose pressure 1.0 the maximum seasonal yield loss the live damage model can produce is 3% of crop value (≈ 3,000¢/acre at the 100,000¢/acre provisional crop value). The only goose-targeting controls cost 900¢/acre (repellent, 38% efficacy, 30-day persistence) and 3,400¢/acre (bird netting, 70% efficacy, 120 days), so neither can repay under the live damage math; yet the payback guard accepts repellent at pressure ≥ 0.132. See [findings-and-fixes.md](findings-and-fixes.md) and [stage-08-profit-invariants.md](stage-08-profit-invariants.md).

## Evidence summary

| Check | Result |
|---|---|
| `goose` profile fields | verified (`peakDay 120`, `spreadDays 90`, `vulnerable 0–150`, `0.03`) |
| Caps / constants | verified (`0.18`, `100_000`, `4`, `12`, `30`) |
| Public wildlife tools | 3 registered, provider-visible, phase-gated |
| Seeded draw | `wildlife` stream, day+field+year addressed, no baseline |
| Damage reaches yield | yes — `fieldPestQuality` → `advanceFieldCrop` → `biologicalYieldPerAcre` |
| Hidden-truth leakage | present in public status / install payback paths |
| Economics | **fails source arithmetic** (threshold mispriced by exposure days) |
| Runtime probe | not performed |

## Report contents

- [verification.md](verification.md) — source anchors, tool/registry trace checks, method
- [findings-and-fixes.md](findings-and-fixes.md) — ranked findings, exact fixes, positive/negative regressions
- [stage-01-identity-profile.md](stage-01-identity-profile.md)
- [stage-02-seeded-pressure.md](stage-02-seeded-pressure.md)
- [stage-03-threshold-floor.md](stage-03-threshold-floor.md)
- [stage-04-live-damage.md](stage-04-live-damage.md)
- [stage-05-control-install.md](stage-05-control-install.md)
- [stage-06-observation-alerts.md](stage-06-observation-alerts.md)
- [stage-07-failure-modes.md](stage-07-failure-modes.md)
- [stage-08-profit-invariants.md](stage-08-profit-invariants.md)

## Method and evidence classes

- `source-verified` — read directly from the current tree on 2026-12-29.
- `runtime-probed` — none used; no dispatcher or engine run was performed.
- `committed-artifact` — no committed artifact was treated as current behaviour.
- `historical` — only used to note that prior placeholder contents were overwritten.
- Reproducible observation: `wildlifePressure(seed, clock, field)` uses `uniform(seed, 'wildlife', clock.day, rngPhaseCoordinate(yearIndex, 'wildlife', 'field', field.id), speciesIndex)` and `round(raw * max(0, 1 − |day − 120|/90) * 100) / 100`.
- Reproducible arithmetic: the per-species maximum daily damage is `1.00 × 0.03` (3%), and `MAX_WILDLIFE_DAMAGE_SHARE` is 0.18.
