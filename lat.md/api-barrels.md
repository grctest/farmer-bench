# API barrels

Generated and handwritten barrels expose curated facets without leaking internal module layout.

Consumers import from these barrels, which lets internal files move without breaking the API. See [[public-api#API surface]] for versioning and settings.

## Top-level barrels

The package root and operational surface are the two public entry points.

[[src/farmbench/index.ts]] re-exports the public facets, while [[src/farmbench/public-engine.ts]] exposes the engine-only surface. [[src/farmbench/ops-surface.ts]] re-exports operational facets used by the CLI.

## Engine facets

Engine exports are split by domain to keep generated docs readable.

[[src/farmbench/public/engine-core.ts]], [[src/farmbench/public/engine-finance.ts]], [[src/farmbench/public/engine-livestock.ts]], [[src/farmbench/public/engine-markets.ts]], [[src/farmbench/public/engine-operations.ts]], [[src/farmbench/public/engine-production.ts]], and [[src/farmbench/public/engine-misc.ts]] group the engine surface. Advisories enter through the core facet via [[src/farmbench/engine/advisories.ts#advisorAdvice]], and livestock stress helpers such as [[src/farmbench/engine/livestock-depth.ts#heatStressIndex]] and [[src/farmbench/engine/livestock-ration.ts#heatFertilityFactor]] reach both the engine-only surface and the root through the livestock facet.

## Domain barrels

Domain barrels re-export catalog, config, core, persistence, providers, runner, season, tools, and validity.

[[src/farmbench/public/catalog.ts]], [[src/farmbench/public/config.ts]], and [[src/farmbench/public/core.ts]] cover data and primitives; `config.ts` is the logging view exposing [[src/farmbench/logging.ts#createLogger]], while settings and version constants live in `ops-config.ts`. [[src/farmbench/public/persistence.ts]] and [[src/farmbench/public/providers.ts]] expose their layers. [[src/farmbench/public/runner.ts]], [[src/farmbench/public/season.ts]], [[src/farmbench/public/tools.ts]], and [[src/farmbench/public/validity.ts]] are pass-through aliases of the corresponding operations facets, so the same values are reachable from both groupings.

## Operations facets

Operational barrels split configuration, runner, season, tools, and validity views.

[[src/farmbench/public/ops-config.ts]], [[src/farmbench/public/ops-runner.ts]], [[src/farmbench/public/ops-season.ts]], [[src/farmbench/public/ops-tools.ts]], and [[src/farmbench/public/ops-validity.ts]] back the CLI; `ops-config.ts` carries settings such as [[src/farmbench/settings.ts#loadSettings]] plus the version constants. [[src/farmbench/public/ops.ts]] is a convenience aggregate of [[src/farmbench/ops-surface.ts]] that is not re-exported by [[src/farmbench/index.ts]].
