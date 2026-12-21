# FarmBench knowledge graph

This directory defines the high-level concepts, business logic, and architecture of this project using markdown. It is managed by [lat.md](https://www.npmjs.com/package/lat.md) — a tool that anchors source code to these definitions.

Source modules carry `// @lat:` comments that link a concrete section — for example `// @lat: [[architecture]]` — describing their behavior. Start with [[architecture]] when changing a subsystem.

Current remediation status: the live fix log for this session is [[hmm/08-implementation-status.md]], with per-finding source evidence in the `hmm/refresh-*.md` digests. Its comparability breaks are reflected in [[provenance-integrity]], [[validity]], [[persistence]] and [[scoring]].

- [[architecture]] — module layers, run lifecycle, rulesets.
- [[simulation]] — tick order, phase clock, determinism, state.
- [[tools]] — tool registry, dispatcher sessions, observations.
- [[scoring]] — NAV buckets, seasons, rankability, validity gates, counterfactual lenses.
- [[persistence]] — run store, manifests, archives.
- [[catalog]] — catalog bundles and run configuration.
- [[finance]] — ledger, night settlement, credit, tax, bankruptcy.
- [[crops]] — soil, development, yield, harvest, quality grading and advisory sale overlays, nutrients, forage, perennial blocks and greenhouses.
- [[flowers]] — ornamental repeat-cut crops, bunch units, grading, cold chain, and florist settlement.
- [[livestock]] — herds, detail levels, apiary, dairy, processing.
- [[spatial-realism]] — zones, grid truth, sharding, grid snapshots.
- [[events-markets]] — prices, contracts, events, shocks, competitors.
- [[providers]] — adapter contract, session loop, fidelity.
- [[validity]] — publication gates V1–V13, nightly harness, calibration, exploits, performance profiles, independent verifiers, portable seal verification, authority evidence, and default/strict profiles.
- [[cli-and-operations]] — commands, settings, replay, reports, human play.
- [[operator-dashboard]] — local Elysia API, Astro dashboard, jobs, read-only evidence views.
- [[web-client]] — Astro browser client: API layer, guided-farm logic, islands and components.
- [[testing]] — unit/integration/property/golden suites and gates.
- [[tests]] — enforced per-suite test specifications with code backlinks.
- [[core-primitives]] — IDs, money, units, calendar, numerics, errors.
- [[scheduler]] — work orders, zone coverage, capacity, carry-over, service contracts, automation.
- [[machinery-labor]] — machinery wear, fuel, crew, upkeep, inputs.
- [[land-water]] — parcels, leases, water rights, drainage, history.
- [[compliance-trade]] — filings, certifications, labels, food safety, chain audits, records.
- [[community-welfare]] — neighbours, standing and drift complaints, coops, reputation, donations, animal care and owner wellbeing.
- [[information-programs]] — advice, sensors, programs, insurance.
- [[tool-domains]] — registry groups, dry-run, result codes, schemas.
- [[runner-scripts]] — scripted drivers, provisional lifecycle bands, personas, scenario stress packs and library validation, difficulty/conduct, delegation, playbooks, and whole-farm plans.
- [[season-workflows]] — planning with seed-set commitments, manifests and sealing, progress, pilots and human baselines, attempt execution, reports, and cost/closure.
- [[persistence-formats]] — atomic writes, locks, JSON validation, archives.
- [[catalog-domains]] — schemas, registers, water, sensors, operations data.
- [[validity-evidence]] — baselines, lens harness, capabilities, archive drift, errata, retention, coverage, engine exploit probes and automated evidence assembly.
- [[public-api]] — API barrels, versioning, settings, logging.
- [[scripts-and-tooling]] — checks, calibration, release, bench, docs.
- [[state-model]] — core/extended state, canonical envelopes, openings.
- [[weather]] — seeded daily weather, forecasts, field microclimate and soil settlement, hail/drift, climate regimes and compound disasters, seed/rate authority, and smoke/lightning work windows.
- [[precision-agronomy]] — scouting, soil tests, variable rate, trials, pests.
- [[environmental-systems]] — manure, waste, safety, nutrient plans.
- [[marketing-channels]] — specialty, direct, forward, ecosystem, elevator, input quotes, sale routing, fish pricing.
- [[finance-night]] — ordered Night finance subsystems and settlements.
- [[livestock-systems]] — genetics, disease, nutrition, welfare, housing.
- [[crop-operations]] — interventions, nutrients, hauling, quality, valuation.
- [[spatial-internals]] — kernels, shards, LOD, deltas, coverage masks.
- [[tool-catalog]] — every tool domain group and its coverage.
- [[design-decisions]] — determinism, comparability, immutability, hash order, evidence, gameability, bounded caches, advisory layer parity, and compile-time strictness.
- [[glossary]] — shared vocabulary across all layers.
- [[state-seams]] — per-domain state modules and catalog references.
- [[invariants]] — invariant hub and per-domain validators.
- [[engine-support]] — effects, physics, timing, calibration, zones.
- [[enterprise-economics]] — ancillary income, honey, insurance, options.
- [[nutrient-herd-detail]] — uptake shapes, guidance, cohort caps, reserves.
- [[runner-internals]] — transcripts, guards, limits, results, provenance.
- [[tool-plumbing]] — livestock handlers, work-order variants, system groups.
- [[catalog-loaders]] — animal, crop, calendar, chain, parcel loaders.
- [[api-barrels]] — public and ops re-export surfaces.
- [[cli-commands]] — catalog, smoke, leaderboard with advisory rank warnings, pilot-report, replay (strict/frames), timeline, diff, report and single-run guard.
- [[error-model]] — taxonomy, tool codes, boundaries, fallbacks.
- [[agent-memory]] — sections, patches, scratchpad, archival.
- [[provenance-integrity]] — canonical hashing, snapshot and seal chains, portable provenance digests, archive roots, cross-linking, and opt-in cache-verification disclosure.
