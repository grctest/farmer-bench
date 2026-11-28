# Hail-swath farmer — agentic readiness (v2 re-audit)

**Verdict: Partially ready — per-field swath geometry and damage are real, but no hail fires on the audit seed, out-of-swath fields still take a background hit, and location cannot change published NAV.**

Lens: Wind-driven hail swaths — swath geometry and per-field multipliers deciding which fields are struck and how hard. Persona: an AI agent playing a fixed-seed (`"1"`) 365-day season through the public tool surface, with no live model provider. This is a **source-first re-audit against the current tree**: every section-4 symbol was opened and its callers traced. Evidence tags: `[source-verified]` = direct file/symbol read; `[runtime-probed]` = probe executed with Node 26 type-stripping (no `bun` binary); `[committed-artifact]` = checked-in reference/golden file. No source, tests, config, `lat.md/`, prompts, or golden/reference artifacts were modified.

## Stage index

- [stage-1-orientation.md](stage-1-orientation.md) — Wind/field locations visible; swath threat not.
- [stage-2-swath-geometry.md](stage-2-swath-geometry.md) — Geometry is wind-dependent, but dormant on the audit seed.
- [stage-3-per-field-intensity.md](stage-3-per-field-intensity.md) — Per-field intensity is real, but out-of-swath is not clean.
- [stage-4-damage.md](stage-4-damage.md) — Damage settles with a sharp 0.6 kill cliff.
- [stage-5-response.md](stage-5-response.md) — Scout/replant/insurance do not key to hail severity.
- [stage-6-settlement.md](stage-6-settlement.md) — Field-specific losses exist in code but are dormant/unattributed on the audit seed.
- [stage-7-profit.md](stage-7-profit.md) — All seeds unprofitable; counterfactual is a synthetic yield injection.

## Key design docs

`lat.md/weather.md#Field weather`, `lat.md/spatial-realism.md`, `lat.md/crops.md#Yield and harvest`, `lat.md/tool-domains.md#Schema fallbacks`, `lat.md/tool-catalog.md`, root `README.md`.

## Key symbols

`weather.ts#hailSwathIntensity`, `#hailDamageForField`; `spatial/weather-field.ts#hailSwathForDay`; `yield.ts#hailDamageFactor`; `agronomy.ts#createAgronomySystem`; `observe.ts#buildObservation`; `tools/registry/quotes.ts#setFieldMicroclimate`; `runner/lifecycle-drivers-environmental.ts#cropLens`.

## What works (source-verified / runtime-probed)

- [source-verified] `hailDamageForField` multiplies regional × swath × multiplier — no `Math.max(..., regional)` floor (`weather.ts:1318-1327`).
- [source-verified] `set_field_microclimate` lets an agent set field centroids and hail risk multipliers (`quotes.ts:926-1016`); `hailDamagePct` observed and stage-weighted damage settles (`yield.ts:416-435`).

## What is broken or missing for an AI agent (source-verified / runtime-probed / committed-artifact)

- [runtime-probed] 0 hail triggers on seed "1" over 365×4 draws (p=0.20), so swath geometry/damage are dormant; a `hail_replant_squeeze` run-config campaign can arm hail but is not a public agent tool.
- [source-verified] Out-of-swath fields still receive `0.3 × regional` background intensity (`agronomy.ts:1229`, `:173`).
- [committed-artifact] All seeds unprofitable; the counterfactual is a 160/50 bu/ac injection.

## Findings

7 current (reproducing) findings: H-01, H-02, H-03, H-04, H-05, H-06, H-07. See [findings-and-fixes.md](findings-and-fixes.md) for severity-ranked findings, exact file/symbol fixes, and the list of previously reported items that no longer reproduce.
