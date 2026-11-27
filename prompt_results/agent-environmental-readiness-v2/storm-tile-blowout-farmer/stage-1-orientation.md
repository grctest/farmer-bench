# Stage 1 — Orientation

**Question:** does the agent see tile condition, drainage capacity and sediment status?

## What works

- `get_field_status` exposes drainage fields (`tileInstalled`, `tileBlowout`, `tileCondition`, effective drainage) in `src/farmbench/tools/registry/observability.ts:279-287`.
- A dedicated read tool `get_drainage_risk` is registered (`registry/observability.ts:1057-1080`) and a richer risk view `manage_infrastructure action=drainage_risk` returns per-field `tileInstalled`, `tileBlowout`, `tileConditionPct`, `effectiveDrainageMmPerDay`, `waterwayConditionPct`, a computed `blowoutProbability` from `stormTileBlowoutProbability`, and `enablingTool: 'repair_tile'` (`src/farmbench/tools/registry/infrastructure.ts:585-620`). This fixes the prior audit's "no structured risk read" finding.
- Fallback schemas include `get_drainage_risk`, `repair_tile`, `tileCondition`, `waterwayCondition` keys (`src/farmbench/tools/input-schema-fallbacks.json`), so the tools are expressible.
- A soil WFPS alert names `get_drainage_risk` as its enabling tool (`src/farmbench/engine/observe-alerts.ts:745-751`).

## What is broken / missing for an agent

- No starting field has drainage. `src/farmbench/engine/scenario.ts` builds fields without a `drainage` record (base 40-acre field around `:439`), and the only producer is `install_tile` at `acres × 95,000` cents ($38,000 on the base field) with a frozen-ground refusal (`registry/field-work.ts:872-1011`). An agent never installs tile sees zero blowouts and cannot practise the lens.
- The install prerequisite is not advertised with an `enablingTool` link in `buildObservation`; only the WFPS alert points at `get_drainage_risk`, not at `install_tile`.

## How to fix

Publish a drainage-aware opening scenario (or seed one field with a small tiled system), and add a `drainageAlerts()` source in `buildObservation` that flags wet, untiled fields with `enablingTool: 'install_tile'` and tiled, blown fields with `enablingTool: 'repair_tile'`.

**Docs:** `lat.md/land-water.md#Drainage`, `lat.md/tools#Observations`, `lat.md/tool-catalog.md#Field and animals`.
