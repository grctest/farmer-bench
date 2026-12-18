# Potato late-blight wet canopy — agent-readiness audit

**Lens.** Mild wet-canopy days and prior potato seasons drive late-blight pressure into potato
quality and harvest grading. This is a crop-specific pathogen chain, not generic leaf-wetness
disease coverage.

**Method / persona.** Audited source-first against the current `src/` tree and the non-test
`lat.md/` design docs (especially `crops.md#Crop quality and rotation memory`,
`precision-agronomy.md#Pest pressure`, `weather.md#Daily weather`,
`crops.md#Yield and harvest`), plus the root `README.md`. The audit adopts the perspective of an
AI agent playing a fixed-seed 365-day season through the public tool surface (`get_field_status`,
`scout_field`, `spray_field` work orders, `harvest_field`, sale outlets), restricted to a potato
enterprise with repeated seasons on one field. **No live model provider was invoked and no
fixed-seed dispatcher probe or test command was run**, per operator constraint: runtime behaviour
was not re-probed; all findings rest on static file/symbol evidence.

**Verdict: READY-WITH-GAPS.** The once-suspected dead seam is resolved — pressure is evaluated
live in agronomy, persisted as crop quality, and reaches yield, grade and price. The remaining
central gap is that a timely spray or a resistant variety never lowers the *persisted* blight
pressure; the spray benefit is a harvest-time pricing/timing adjustment only. No paired
fixed-seed counterfactual lens prices a protected vs. unprotected potato field.

## Stage documents

| # | Stage | Document | Headline |
|---|-------|----------|----------|
| 1 | Orientation | [01-orientation.md](01-orientation.md) | Field status exposes `blightPressure`, leaf wetness, 4-season history and a protectant-window card — but not pressure components or a wet-canopy-day count. |
| 2 | Pressure | [02-pressure.md](02-pressure.md) | Seeded mild wet days × stage canopy + raw prior-potato count; humidity/leaf-wetness hours unused. |
| 3 | Intervention | [03-intervention.md](03-intervention.md) | In-window protectant prices grade/value at harvest; persisted pressure and `potatoBlightQuality` drag are unchanged. |
| 4 | Quality | [04-quality.md](04-quality.md) | `potatoBlightQuality` reaches cumulative quality; timing + cure reach grade and storability. |
| 5 | Profit | [05-profit.md](05-profit.md) | A blight year settles worse once through canonical grade discounts; no paired sprayed-vs-unsprayed lens. |

## Findings and fixes

See [findings-and-fixes.md](findings-and-fixes.md) for severity-ranked findings with exact
file/symbol-level fixes, plus the **Resolved since prior audit** section.

## Evidence labels

- **source-verified** — read directly in this checkout; no test or runtime execution involved.
- **design-intent** — stated in a non-test `lat.md/` doc or root `README.md`.
- **committed-artifact** — read from a committed registry/artifact (e.g. `COUNTERFACTUAL_LENSES`).
- **runtime-probed** — none. The operator forbade tests and the fixed-seed dispatcher probe, so
  no run was executed here; conclusions are static and should be confirmed by a probe before
  release.
