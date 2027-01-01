# API barrels

Generated and handwritten barrels expose curated facets without leaking internal module layout.

Consumers import from these barrels, which lets internal files move without breaking the API. See [[public-api#API surface]] for versioning and settings.

The generated facet files are kept honest by [[scripts/check-api-barrels.ts]], a read-only gate that compares runtime export-name sets. The older `api:check` inspects only [[src/farmbench/index.ts]], so reciprocal drift between the root, engine-only, and operational surfaces could otherwise ship unnoticed. The gate requires [[src/farmbench/public-engine.ts]] and [[src/farmbench/public/engine.ts]] to expose exactly the same names, every [[src/farmbench/ops-surface.ts]] export to be reachable from the root, and each individual `ops-*` facet to be fully represented in both the aggregate and the root. Because the barrels are the contract, internal modules can move freely as long as these sets stay stable. The published [[src/farmbench/api-manifest.json]] is generated from this same surface by [[scripts/generate-api-manifest.ts]], so export drift would also desynchronise the manifest; see [[public-api#API surface]] for its versioning rules. The facet files themselves carry `@lat:` markers tying each barrel back here, and the check script never rewrites them.

## Top-level barrels

The package root and operational surface are the two public entry points.

[[src/farmbench/index.ts]] re-exports eleven public facets (catalog, config, core, engine, ops-config, persistence, providers, runner, season, tools, and validity) and owns no symbols of its own, so a name's source file can change without a caller edit. [[src/farmbench/public-engine.ts]] narrows that to seven engine facets for consumers that need simulation helpers but not CLI/provider wiring, while [[src/farmbench/ops-surface.ts]] narrows it to five operational facets used by the CLI. The ops set must remain a subset of the root set — [[scripts/check-api-barrels.ts]] fails if an ops-only name appears — which keeps one import path valid for scripts and tests. Deep imports into `src/farmbench/engine/**` bypass this contract and are not covered by the gate. These three paths are stable import targets: scripts can use the ops surface and library consumers the root without either group depending on the other's private modules. Note that the root includes both the logging-only `public/config.ts` and the settings/version `public/ops-config.ts`, so a root consumer sees both views; the two narrow surfaces are the way to opt into just one.

## Engine facets

Engine exports are split by domain to keep generated docs readable.

[[src/farmbench/public/engine-core.ts]], [[src/farmbench/public/engine-finance.ts]], [[src/farmbench/public/engine-livestock.ts]], [[src/farmbench/public/engine-markets.ts]], [[src/farmbench/public/engine-operations.ts]], [[src/farmbench/public/engine-production.ts]], and [[src/farmbench/public/engine-misc.ts]] group the engine surface. Advisories enter through the core facet via [[src/farmbench/engine/advisories.ts#advisorAdvice]], and livestock stress helpers such as [[src/farmbench/engine/livestock-depth.ts#heatStressIndex]] and [[src/farmbench/engine/livestock-ration.ts#heatFertilityFactor]] reach both the engine-only surface and the root through the livestock facet. The core facet is the broadest one: it carries the run facade [[src/farmbench/engine/facade.ts#createRun]], the bounded memory API [[src/farmbench/engine/memory.ts#parseMemoryPatch]], clock phases [[src/farmbench/engine/clock.ts#PHASES]], and fallback constants such as [[src/farmbench/engine/run-config.ts#FALLBACK_STARTING_CAPITAL]]. [[src/farmbench/public/engine.ts]] re-exports all seven facets in one flat namespace, and the gate compares its name set with `public-engine.ts`, so a facet cannot silently gain or lose a symbol. These are static export lists, not a plugin registry: a new engine helper stays private to consumers until someone adds it to a facet. The livestock and markets facets also publish advisory helpers such as [[src/farmbench/engine/elevator.ts#elevatorSettlementCents]]; reachability through a barrel says nothing about whether the helper has a live internal caller, which is why [[catalog-domains#Operations catalogs]] distinguishes advertised calculators from settlement authority.

#### Core runtime facet

The core facet is the broadest engine view, carrying the run facade, memory API, clock phases and fallback constants.

- [[src/farmbench/public/engine-core.ts]] publishes the run facade, bounded memory API, clock phases and fallback constants.

Defined in [[src/farmbench/public/engine-finance.ts]], [[src/farmbench/public/engine-livestock.ts]], [[src/farmbench/public/engine-markets.ts]], [[src/farmbench/public/engine-misc.ts]], [[src/farmbench/public/engine-operations.ts]] and [[src/farmbench/public/engine-production.ts]].

#### Production and livestock facets

Agronomy, crop completion, field history, harvest, herd and colony helpers reach consumers through the production and livestock facets.

- [[src/farmbench/public/engine-production.ts]] exposes agronomy, crop completion, field history and harvest helpers.
- [[src/farmbench/public/engine-livestock.ts]] exposes bee-colony, livestock production and stress helpers.

#### Markets and finance facets

Market, drying, settlement, certification and lending helpers are published by the markets and finance facets.

- [[src/farmbench/public/engine-markets.ts]] publishes market, drying and elevator settlement helpers.
- [[src/farmbench/public/engine-finance.ts]] publishes certification and finance helpers.

#### Operations and miscellaneous facets

Compliance, ancillary income and the remaining engine helpers are covered by the operations and miscellaneous facets.

- [[src/farmbench/public/engine-operations.ts]] covers compliance and operational engine helpers.
- [[src/farmbench/public/engine-misc.ts]] covers ancillary income and other miscellaneous engine helpers.

## Domain barrels

Catalog, config, core, persistence, providers, runner, season, tools, and validity are re-exported by the domain barrels.

[[src/farmbench/public/catalog.ts]], [[src/farmbench/public/config.ts]], and [[src/farmbench/public/core.ts]] cover data and primitives; `config.ts` is deliberately a logging-only view exposing [[src/farmbench/logging.ts#createLogger]] and logger types, while settings and version constants are an ops concern and live in `ops-config.ts`. [[src/farmbench/public/persistence.ts]] and [[src/farmbench/public/providers.ts]] expose their layers. [[src/farmbench/public/runner.ts]], [[src/farmbench/public/season.ts]], [[src/farmbench/public/tools.ts]], and [[src/farmbench/public/validity.ts]] are one-line `export *` aliases of the matching ops facets, which is why their names are reachable from both groupings without any duplicated declarations. A symbol added only to an internal module is invisible here until the owning barrel lists it. Each facet is curated rather than a mirror of its directory: [[src/farmbench/public/core.ts]] publishes selected calendar, canonical-hash, error, id, money, unit, and numerics helpers rather than every file under `src/farmbench/core/`, and [[src/farmbench/public/catalog.ts]] publishes loader and schema types rather than raw JSON. That curation is what lets internal files be reorganised without an API change. The core facet now also publishes previously documented-but-unreachable helpers: calendar conversions ([[src/farmbench/core/calendar.ts#absoluteRunDay]], [[src/farmbench/core/calendar.ts#daysInMonth]], [[src/farmbench/core/calendar.ts#monthDayToOrdinal]], [[src/farmbench/core/calendar.ts#janDayOfYearFromRunDay]], [[src/farmbench/core/calendar.ts#runDayFromJanDayOfYear]], [[src/farmbench/core/calendar.ts#DAYS_PER_CROP_YEAR]], [[src/farmbench/core/calendar.ts#TICKS_PER_CROP_YEAR]]), id allocators ([[src/farmbench/core/ids.ts#nextSequenceNumber]], [[src/farmbench/core/ids.ts#uniqueNoticeId]], [[src/farmbench/core/ids.ts#stableNoticeId]], [[src/farmbench/core/ids.ts#uniquePrefixedId]], [[src/farmbench/core/ids.ts#nextSequenceAfter]]), integer guards ([[src/farmbench/core/money.ts#addSafeIntegers]], [[src/farmbench/core/money.ts#assertNonNegativeInteger]]), [[src/farmbench/core/rng.ts#rngPhaseCoordinate]], and canonical helpers ([[src/farmbench/core/canonical.ts#sha256HexUtf8]], [[src/farmbench/core/canonical.ts#canonicalStringifyCached]], [[src/farmbench/core/canonical.ts#compareCodeUnits]]). Each newly reachable name is also listed in [[src/farmbench/api-manifest.json]] with the fingerprint recomputed over the full sorted export set.

#### Data and primitives

Catalog, core and config barrels expose catalog data, shared primitives and the logging view.

- [[src/farmbench/public/catalog.ts]] publishes loader and schema types rather than raw JSON.
- [[src/farmbench/public/core.ts]] publishes selected calendar, hashing, error, id, money, unit and numerics helpers.
- [[src/farmbench/public/config.ts]] is the logging-only view exposing the logger and its types.

Defined in [[src/farmbench/public/persistence.ts]], [[src/farmbench/public/providers.ts]], [[src/farmbench/public/runner.ts]], [[src/farmbench/public/season.ts]], [[src/farmbench/public/tools.ts]] and [[src/farmbench/public/validity.ts]].

#### Persistence and providers

Persistence and provider barrels expose run storage and model-provider adapters.

- [[src/farmbench/public/persistence.ts]] exposes archive, run-directory and bundle helpers.
- [[src/farmbench/public/providers.ts]] exposes provider adapters and model-listing helpers.

#### Ops-facet aliases

Runner, season, tools and validity barrels are one-line aliases of the matching operations facets.

- [[src/farmbench/public/runner.ts]] aliases the runner ops facet.
- [[src/farmbench/public/season.ts]] aliases the season ops facet.
- [[src/farmbench/public/tools.ts]] aliases the tools ops facet.
- [[src/farmbench/public/validity.ts]] aliases the validity ops facet.

## Operations facets

Operational barrels split configuration, runner, season, tools, and validity views.

[[src/farmbench/public/ops-config.ts]], [[src/farmbench/public/ops-runner.ts]], [[src/farmbench/public/ops-season.ts]], [[src/farmbench/public/ops-tools.ts]], and [[src/farmbench/public/ops-validity.ts]] back the CLI; `ops-config.ts` carries settings such as [[src/farmbench/settings.ts#loadSettings]] plus the `ENGINE_VERSION`, `SCHEMA_VERSION`, and `VERSION` constants from `version.ts`. [[src/farmbench/public/ops.ts]] is a convenience aggregate whose entire body is `export * from '../ops-surface.ts'`; it is not among the eleven root re-exports, so importing it is an explicit choice that does not change the root name set. The CLI-facing views are generated over the runner, season, tools, and validity layers, and root consumers reach the same functions through [[src/farmbench/public/runner.ts]] and its siblings. Even though `api:check` passes on the root, reciprocal drift between these facets is only caught by the dedicated gate described above. A CLI-visible export must therefore be added both to its owning facet and to the aggregate to be reachable from the ops entry point. [[scripts/check-api-barrels.ts]] compares each `ops-*` facet's export set against both [[src/farmbench/ops-surface.ts]] and the root, so a helper exported from an ops facet but omitted from either fails the gate.

#### Configuration and versioning

The config facet carries settings loading plus the engine, schema and package version constants.

- [[src/farmbench/public/ops-config.ts]] carries settings such as `loadSettings` plus `ENGINE_VERSION`, `SCHEMA_VERSION` and `VERSION`.

Defined in [[src/farmbench/public/ops-runner.ts]], [[src/farmbench/public/ops-season.ts]], [[src/farmbench/public/ops-tools.ts]], [[src/farmbench/public/ops-validity.ts]] and [[src/farmbench/public/ops.ts]].

#### Runner and season views

Runner and season facets back CLI runs and season workflows.

- [[src/farmbench/public/ops-runner.ts]] exposes runner types and helpers used by the CLI.
- [[src/farmbench/public/ops-season.ts]] exposes the season and human-baseline CLI entry points.

#### Tools and validity views

Tools and validity facets expose the tool registry surface and evidence-validity checks.

- [[src/farmbench/public/ops-tools.ts]] exposes the tool registry, lookup helpers and dry-run previews.
- [[src/farmbench/public/ops-validity.ts]] exposes operator-evidence hashing and validity checks.

#### Aggregate ops barrel

The ops aggregate is a single convenience re-export of the operational surface.

- [[src/farmbench/public/ops.ts]] re-exports the operational surface and is not among the eleven root re-exports.
