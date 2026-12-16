# Hidden-pressure-threshold farmer — agent-readiness audit

Lens: hidden wildlife/pest pressure stays unpublished while noisy sightings and economic thresholds still drive real treatments. Persona: an AI agent running one fixed-seed 365-day season through the public tool surface (no live model provider).

**Verdict: NOT READY.** The pressure is seeded and isolated, sightings are noisy, and thresholds do drive damage and treatments. But `get_wildlife_status` (and the install path) fall back to the raw hidden draw when a sighting is stale and publish economic figures that are an invertible function of it, plus an exact `fieldDamageFactor` - so the "hidden" pressure is recoverable.

## Stage documents

| # | Stage | Document | Headline |
|---|---|---|---|
| 1 | Stream isolation | [01-stream-isolation.md](01-stream-isolation.md) | `wildlife` is a registered stream; phase includes field id, index per species. |
| 2 | Hidden pressure | [02-hidden-pressure.md](02-hidden-pressure.md) | `wildlifePressure` is engine truth; it has tool-layer callers that publish derived values. |
| 3 | Noisy sightings | [03-noisy-sightings.md](03-noisy-sightings.md) | `wildlifeObservation` adds bounded noise and keeps zero exactly zero. |
| 4 | Economic threshold | [04-economic-threshold.md](04-economic-threshold.md) | `economicThresholdPressure` feeds both wildlife decisions and pest settlement. |
| 5 | Treatment | [05-treatment.md](05-treatment.md) | Spray/install mutate state and charge the ledger. |
| 6 | Leak check | [06-leak-check.md](06-leak-check.md) | Derived economics and damage factor expose the hidden draw. |
| 7 | Determinism | [07-determinism.md](07-determinism.md) | Every draw is seed/day/field addressed. |
| 8 | Evidence and settlement | [08-evidence-settlement.md](08-evidence-settlement.md) | Treatment changes yield and cash; no committed counterfactual. |

See [findings-and-fixes.md](findings-and-fixes.md).

## Evidence labels

**source-verified** = read in this checkout; **committed-artifact** = committed doc/artifact; **runtime-probed** = executed here (none; no targeted test was indispensable); **historical** = CHANGELOG/lat.md past change.
