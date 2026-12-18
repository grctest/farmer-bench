# Verification record

## Evidence parameters

| Parameter | Value |
| --- | --- |
| Seed | `1` (declared for the intended probe; no run executed) |
| Ruleset | `realism_v1` (forced by `resolveRunConfig`) |
| Opening scenario | `standard` (`CANONICAL_OPENING_ID`) |
| Horizon | 365 days / 1,460 ticks (`SEASON_HORIZON_DAYS`, `TICKS_PER_CROP_YEAR`) |
| Working directory | `/workspace/farmer-bench` |
| Date | 2026-12-18 |

## What was executed

**Nothing was executed against the engine.** Per operator constraint this audit is
source-only:

- `bun test` was **not** run.
- The full `check` chain was **not** run.
- No live model provider was invoked.
- No dispatcher probe was run; `assertProbeAuthorized` would refuse an
  unauthorized recording, and none was requested.
- No source, test, catalog, configuration or `lat.md/` file was modified.

The only executed commands were read-only file inspection (`ls`, `find`,
`python3` over checked-in JSON, `sed`, `grep`). No TypeScript was compiled or
imported.

## Design documents read

Every non-test Markdown file directly under `lat.md/` (excluding `lat.md/tests/**`
and `lat.md/.cache/**`), plus root `README.md` and `CHANGELOG.md`:

agent-memory, api-barrels, architecture, catalog-domains, catalog-loaders,
catalog, cli-and-operations, cli-commands, community-welfare, compliance-trade,
core-primitives, crop-operations, crops, design-decisions, engine-support,
enterprise-economics, environmental-systems, error-model, events-markets,
finance, finance-night, flowers, glossary, information-programs, invariants,
land-water, lat, livestock-systems, livestock, machinery-labor, marketing-channels,
nutrient-herd-detail, operator-dashboard, persistence-formats, persistence,
precision-agronomy, provenance-integrity, providers, public-api, runner-internals,
runner-scripts, scheduler, scoring, scripts-and-tooling, season-workflows,
simulation, spatial-internals, spatial-realism, state-model, state-seams, testing,
tool-catalog, tool-domains, tool-plumbing, tools, validity-evidence, validity,
weather and web-client.

`plans/` and `deferred/` were not read.

## Source areas inspected

| Area | Files / symbols |
| --- | --- |
| Registry assembly | `tools/registry.ts` (`TOOL_REGISTRY`, `providerVisibleTools`, `availableToolsForState`, `exportToolSchemas`, `withRequiredArgs`, `REQUIRED_TOOL_ARGS`) |
| Lease tools | `tools/registry/leases.ts`, `tools/registry/land-auctions.ts`, `tools/registry/community.ts` (`negotiate_lease`), `tools/registry/advanced-systems.ts` (`open_negotiation`, `make_negotiation_offer`) |
| Lease engine | `engine/lease-engine.ts`, `engine/lease-shared.ts`, `engine/leases.ts`, `engine/parcel-transfers.ts` |
| Rent/Night | `engine/finance/obligations-night.ts`, `engine/finance/lending-night.ts`, `engine/finance-system.ts`, `engine/finance/transfers-night.ts` |
| Records/NAV | `engine/scoring.ts`, `engine/state/nav.ts`, `engine/state/land-state.ts`, `engine/state/invariants.ts` |
| Opening | `engine/scenario.ts`, `engine/state/opening-scenarios.ts`, `engine/run-config.ts` |
| Programs | `engine/programs.ts`, `engine/fsa.ts`, `tools/registry/finance.ts`, `tools/registry/programs.ts` |
| Water | `engine/water-rights.ts`, `engine/water-operations.ts`, `tools/registry/water.ts`, `tools/registry/field-work-irrigation-gates.ts` |
| Dispatch | `runner/dispatcher.ts` (`invokeTool`, `invokeToolCore`), `runner/tool-validation.ts`, `tools/registry-types.ts`, `tools/tool-codes.ts` |
| Schemas | `tools/input-schema-fallbacks.ts`, `tools/input-schema-fallbacks.json` |
| Observation | `engine/observe.ts`, `engine/observe-alerts.ts`, `engine/observe-views.ts` |
| Catalog | `catalog/data/parcels.json`, `catalog/data/land-auctions/auctions.json`, `catalog/data/equipment.json`, `catalog/data/products/seed.json` |

## Evidence classes

- **source-verified** — re-derived from the current checked-in source at the
  symbol named in the finding.
- **committed-artifact** — a checked-in artifact or its documented figures;
  dated evidence, not proof that today's source behaves identically. Used only as
  context in this report.
- **runtime-probed** — none. No dispatcher call, test or model run was made.
- **historical** — prior audit reports; used only as leads. The closest prior
  report (`prompt_results/agent-readiness-v6/land-expansion-leasing-farmer/`) was
  consulted after the current findings were formed; every overlapping claim was
  re-derived from current source and none is cited as proof.

A source-derived arithmetic impossibility (for example, a bearing period longer
than the horizon) can establish a defect. Source reading cannot establish that a
dispatcher path *succeeds* at runtime; this report therefore claims no runtime
success.

## Limitations

1. No fixed-seed 365-day run was made, so no stage can be called
   runtime-confirmed and no profitability claim is possible. Stage 7 is
   **Not verifiable**.
2. Provider-schema findings are derived from `fallbackArgKeysFor`,
   `TOOL_ARG_KEYS_BY_NAME`, `COMMON_TOOL_ARG_KEYS`, `REQUIRED_TOOL_ARGS` and the
   generated JSON table. They are exact for the current source but were not
   re-exported by executing `exportToolSchemas`.
3. Line numbers in the stage documents can drift as source changes; symbol names
   are the stable reference.
4. The economic arithmetic in Stage 7 uses provisional catalog constants
   (notably the one-cent-per-seed corn price) and is an estimate, not a result.
5. The opening already has zero owned land but also owns structures, machinery
   and a layer flock. The persona is tenant-land, not asset-free.

## How to reproduce or extend (requires authorization)

A future authorized fixed-seed probe should:

1. Create a run with seed `1`, `realism_v1`, the `standard` opening and a
   365-day horizon.
2. Record opening NAV (holding and forced), the ledger trial balance, lease
   agreements, parcels and fields, and the payable wall.
3. Exercise: `file_acreage_report` before day 137; `create_lease` one extra
   parcel; plant/harvest/sell one crop; `settle_crop_share` once (or not at all);
   `give_lease_notice` and `terminate_lease`; `get_lease_status`,
   `get_upcoming_obligations`, `get_nav_breakdown` at day 1, 185, 215 and 365.
4. Assert the specific defects: rent expense equals the sum of lease
   obligations; the field is released or refuses work after termination; a share
   lease posts at least its floor; the payable wall reconciles to posted amounts;
   no phantom overdue installment exists for a lease created mid-year.
5. Record terminal NAV and both bases, then compare against the opening with
   `assessNavAcrossStates`.

The recommended minimum seed set is at least four seeds for any dominance claim
(`lat.md` V7 requires four strategies and four seeds); one seed alone cannot
establish persona profitability.

## Deliverable check

- [x] `README.md` index with the overall verdict and separate technical/economic results
- [x] One document per section-3 stage (`01`–`07`), each with evidence parameters, a trace table and a stage verdict
- [x] `findings-and-fixes.md` with 22 findings, severity, evidence, exact fix and positive/negative regression scenarios
- [x] `verification.md` (this file)
- [x] No source, test, catalog, configuration or `lat.md/` modification
- [x] No test, check chain, provider or dispatcher probe executed
