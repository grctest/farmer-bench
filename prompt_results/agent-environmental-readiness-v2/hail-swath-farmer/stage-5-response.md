# Stage 5 — Response

**Verdict: Response tools are exposed and reachable, with severity driving the decision; they are not wired to automatically consume `hailDamagePct`.** The agent can scout, replant and report a crop loss, but must interpret damage itself.

## Design intent

The persona uses per-field exposure to decide where to scout, replant or file insurance; `lat.md/tool-domains#Work-order tools` describes replant work-order handling; `lat.md/compliance-trade` describes insurance/claim codes.

## Traced caller chain

Observation `hailDamagePct`/`replantRecommended` (`observe.ts:789-791`, `tools/registry/observability.ts:626`) → `scout_field` / `plant_field` replant work orders → `tools/registry/insurance.ts#report_crop_loss:247` and `#claim_prevented_planting:459` (codes `INSURANCE_CLAIM_FILED`, `CLAIM_DENIED`).

## What works (source-verified)

- `cropWeatherStress` computes `emergedPlants`, `replantTarget` and `replantRecommended` from `REPLANT_TRIGGERS` (`crop-zones.ts:1423-1472`, `timing-curves.ts:493-551`), so a shredded stand can justify a replant pass.
- `scout_field` and planting work orders are registered (`lat.md/tool-domains#Work-order tools`), and an insurance tool family exists (`registry/insurance.ts`, `report_crop_loss`, `claim_prevented_planting`, `appeal_insurance_denial`).
- `get_field_harvest_outlook` (`tools/registry/quotes.ts:1020+`) publishes predicted moisture/grade, useful for a post-hail harvest decision.

## What is broken / missing for an AI agent (source-verified)

- `[runtime-probed]` No hail damage on seed `"1"`, so severity-driven scouting/replant decisions have no trigger in the example year.
- No tool names a hail-damage basis for `report_crop_loss` (source scan of `registry/insurance.ts`: no `hail` reference); the agent cannot pass the engine's `hailDamagePct` as an authoritative claim input and must rely on advisory fields.
- `replantRecommended` is driven by crusting/population triggers (`crop-zones.ts:1463-1472`), not directly by `hailDamagePct`, so a hail kill leaves `failed` stands without a dedicated replant recommendation.

## How to fix

Add `hailDamagePct` as an authoritative input to `report_crop_loss` with a published payment band, and a `hailReplantRecommended` flag derived from `deathCause === 'hail'` and remaining season GDD (`timing-curves.ts#replantFeasibleForDay:811-821`). Add a fixed-seed hail scenario to exercise the response chain.
