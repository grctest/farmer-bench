# Hive water stress / forage dearth — agent-readiness audit

Lens: a colony's daily water draw and a drought-driven nectar dearth jointly cut honey gain and
colony health. Persona: an AI agent playing a fixed-seed 365-day season through the public tool
surface (no live model provider), restricted to an apiary under hot dry conditions.

**Verdict: READY-WITH-GAPS.** Water is a live, persisted, consumed resource with a priced and
idempotent refill, stress reaches honey/health/NAV and the agent's readouts, and dearth responds
to drought. What remains: the draw is flat (no heat/drought/colony-size term), a near-full tank is
over-charged, there is no paired watered/dry counterfactual, and the resource is undocumented in
`lat.md` and the tool descriptions.

## Stage documents

| # | Stage | Document | Headline |
|---|-------|----------|----------|
| 1 | Orientation | [01-orientation.md](01-orientation.md) | Reserve and enabling water action readable; capacity/days-of-water and numeric dearth floor are not. |
| 2 | Draw | [02-draw.md](02-draw.md) | 1 L/tick debited from persisted `waterL`, four ticks/day; flat and implicitly 4 L. |
| 3 | Stress | [03-stress.md](03-stress.md) | Dry draw halves nectar and costs 0.5 health/tick; drought dearth stacks after 28 ticks; cliff not slope. |
| 4 | Refill | [04-refill.md](04-refill.md) | Costed, idempotent, repeatable; charges requested litres, not litres stored; no natural source. |
| 5 | Profit | [05-profit.md](05-profit.md) | Loss reaches colony NAV and honey cash; no fixed-seed watered/dry lens measures it. |

[findings-and-fixes.md](findings-and-fixes.md) holds the severity-ranked findings and exact
file/symbol fixes, plus the **Resolved since prior audit** section.

## Findings by severity

- Medium-High: 2 — F1 flat water draw, F2 near-full tank over-charge.
- Medium: 3 — F3 no paired counterfactual lens, F4 docs/tool descriptions omit water, F5 no natural source / flat haul price.
- Low–Medium: 1 — F6 no capacity/days-of-water in the readout.
- Low: 2 — F7 implicit 4 L reserve, F8 one-tick stress cliff / undocumented stacking.

## Method and evidence labels

- **source-verified** — current `src/` file and symbol read and traced in this checkout.
- **committed-artifact** — committed `lat.md` doc or registry entry inspected here.
- **not re-probed** — no dispatcher/seed run was executed. Per operator instruction, no tests
  (`bun test`, harnesses, CI) were run, no live model provider was invoked, and the fixed-seed
  dispatcher probe was skipped. All findings rest on static file/symbol evidence; runtime
  behaviour and the counterfactual NAV delta were not re-measured.
- Historical prior report in this folder was treated only as a lead; every claim was re-derived
  from current source.

Primary sources: `lat.md/livestock.md#Apiary`, `lat.md/livestock-systems.md#Species-specific
husbandry`, `lat.md/weather.md#Daily weather`, `lat.md/enterprise-economics.md#Apiary quality`,
`lat.md/tool-plumbing.md#Bees and apiary`, and the root `README.md`; plus the current code named
in each stage document.
