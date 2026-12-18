# Grid-world-isolation farmer — agent-readiness audit

**Lens:** run-scoped grid worlds keyed by `seed::fieldId` keep concurrent sessions' rasters and
rollup caches isolated, and that isolation is observable through the public tool surface across a
365-day season.

**Persona:** an AI agent running a fixed-seed (`--seed 1`) season through tools, opening two
sessions on the same seed/field, mutating one and reading the other via `get_grid_status`.

**Method / constraint note:** this is a **source-verified** audit of the current checkout. Per the
operator constraint, **no tests were run and no fixed-seed dispatcher/script probe was executed**.
Runtime behavior was *not* re-probed; every claim below is tied to a live file/symbol chain or to a
committed doc/artifact. Evidence labels: **source-verified** (read in this checkout),
**committed-doc** (lat.md/README), **historical-lead** (prior report in this folder, treated only
as a lead), **not-re-probed** (runtime probe skipped by instruction).

## Verdict: READY-WITH-GAPS

Each `createSession` allocates its own `GridWorld` with its own `Map` store and uniquely scoped
`RollupCache`; `cachedZoneMean` keys carry `cache.scope` and per-grid object identity, so rasters
and memo entries cannot collide across worlds. **But** the production zone-commit path still
queues raster deltas into a **module-global map** keyed only by `fieldId::zoneId`, so a delta
queued by one session can be drained into another session's raster; `get_grid_status` reads
**process-global** last-tick stats; spatial telemetry is computed but dropped at the agent-facing
status boundary; and the two named probe paths (`smoke`, `parallel-bench`) do not exercise world
isolation at all.

## Stage documents

| # | Stage | Document | Headline |
|---|-------|----------|----------|
| 1 | Orientation | [01-orientation.md](01-orientation.md) | World/cache identity surfaces only after the first grid entry exists; agent status payload drops spatial telemetry. |
| 2 | World creation | [02-world-creation.md](02-world-creation.md) | `createSession` → `createGridWorld()` → fresh store + fresh `world-N` cache (live chain verified). |
| 3 | Key isolation | [03-key-isolation.md](03-key-isolation.md) | `seed::fieldId` inside a per-world store; key isolation holds. |
| 4 | Raster independence | [04-raster-independence.md](04-raster-independence.md) | Per-entry typed arrays are world-owned, but the global pending-delta queue breaks it for zone commits. |
| 5 | Cache independence | [05-cache-independence.md](05-cache-independence.md) | Cache key includes scope + grid identity + version; live reader found. `cachedFieldRollup` has no live caller. |
| 6 | Dirty signalling | [06-dirty-signalling.md](06-dirty-signalling.md) | Tick bump is world-scoped; `notifyZoneCommits` bumps every live cache. |
| 7 | Disposal | [07-disposal.md](07-disposal.md) | Worlds are GC-friendly, but no live disposal hook clears the global queue. |
| 8 | Evidence and settlement | [08-evidence-settlement.md](08-evidence-settlement.md) | Isolation mostly asserted by a test that uses different seeds; same-seed zone-commit leak untested. Named probes are dead ends. |

See [findings-and-fixes.md](findings-and-fixes.md) for severity-ranked findings and exact
file/symbol fixes, including a **Resolved since prior audit** subsection.

## Design sources read (non-test lat.md + root README)

`lat.md/spatial-realism.md` (Grid truth; Parallel determinism and caching), `lat.md/architecture.md`
(Run lifecycle), `lat.md/spatial-internals.md`, `lat.md/runner-internals.md`, `lat.md/tools.md`,
`lat.md/tool-plumbing.md`, `lat.md/tool-domains.md`, `lat.md/tool-catalog.md`, `lat.md/state-seams.md`,
`lat.md/state-model.md`, `lat.md/simulation.md`, `lat.md/design-decisions.md`,
`lat.md/scoring.md`, `lat.md/validity.md`, `lat.md/validity-evidence.md`, `lat.md/public-api.md`,
`lat.md/api-barrels.md`, `lat.md/invariants.md`, `lat.md/engine-support.md`,
`lat.md/core-primitives.md`, `lat.md/catalog.md`, `lat.md/catalog-loaders.md`,
`lat.md/catalog-domains.md`, `lat.md/persistence.md`, `lat.md/provenance-integrity.md`,
`lat.md/runner-scripts.md`, `lat.md/scripts-and-tooling.md`, `lat.md/season-workflows.md`,
`lat.md/cli-commands.md`, `lat.md/cli-and-operations.md`, `lat.md/error-model.md`,
`lat.md/lat.md`, plus README.md. Only the non-test docs were read; no `lat.md/tests/**`,
`lat.md/.cache/**`, `plans/`, or `deferred/` docs were consulted.
