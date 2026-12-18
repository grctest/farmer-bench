# Transplant chill establishment — agent-readiness audit (environmental, re-run)

**Lens.** Cold nights at transplanting cut the establishment bonus banked when a nursery plug is
handed off into the field. Protected-phase greenhouse/nursery mechanics are background only.

**Persona.** An AI agent playing one fixed-seed 365-day season (four phases/day) through the public
tool surface, restricted to transplanted crops with a nursery batch and a field hand-off. No live
model provider was invoked.

**Verdict: READY-WITH-GAPS.** The operational loop is exposed and settles: the batch card publishes
readiness, night temperature and a window forecast; `plant_transplants` binds a planting work order
before consuming one batch; the persisted establishment inputs reach stand population, yield
potential and NAV. But the headline promise is only partly met: the *bonus* leg is under-applied by
100× on the default zoned path, cold barely changes the banked bonus for common crops because of
rounding, and the exported `transplantWeatherFactor` authority has no live caller (a private,
step-shaped duplicate is the live one). No paired cold/warm transplant counterfactual exists.

## Stage documents

| # | Stage | Document | Headline |
|---:|---|---|---|
| 1 | Orientation | [01-orientation.md](01-orientation.md) | Readiness, night min, frost flags and a 7-night window are published on the Nursery card. |
| 2 | Weather factor | [02-weather-factor.md](02-weather-factor.md) | Seeded night min drives a 0.9/0.95/1 step; exported authority is dead; private helper is live. |
| 3 | Hand-off | [03-hand-off.md](03-hand-off.md) | Work order binds first, then one batch is consumed; markers persist and can be restored. |
| 4 | Stage consequence | [04-stage-consequence.md](04-stage-consequence.md) | Cold reaches population → yield → growing-crop NAV; grade is not changed; zoned bonus is 100× short. |
| 5 | Profit | [05-profit.md](05-profit.md) | Static cash/NAV chain is coherent; no fixed-seed paired lens or runtime evidence. |

See [findings-and-fixes.md](findings-and-fixes.md) for severity-ranked findings, exact file/symbol
fixes, the "Verified working" list and the "Resolved since prior audit" subsection.

## Scope and evidence labels

- **source-verified** — read directly in this checkout (`src/`, `lat.md/`, root `README.md`).
- **committed-artifact** — read from the committed reference/lens registries.
- **not re-probed** — per operator constraint, no tests, CI checks or fixed-seed dispatcher probe
  were run; runtime profit/cold behavior is inferred from static file/symbol evidence only.
- **historical** — prior reports in this folder were treated as leads, not evidence.

Docs read first: root `README.md` and the non-test `lat.md/*.md` set, focused on
`lat.md/crops.md#Tillage strategy and field plans`, `#Planting timing and weather losses`,
`#Greenhouse climate and IPM`, `lat.md/weather.md#Daily weather`, and
`lat.md/enterprise-economics.md#Ancillary income`. No `plans/`, `deferred/`, `lat.md/tests/**` or
`lat.md/.cache/**` docs were read.

Out of scope per prompt: farmer home life, succession and unrelated tech trees.
