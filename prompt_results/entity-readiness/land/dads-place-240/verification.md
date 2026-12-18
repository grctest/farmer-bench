# Verification and limits — `dads_place_240`

## Persona / run record

| Field | Value |
|---|---|
| Seed | `1` (fixed, recorded; no run performed) |
| Ruleset | `standard` (default; zones/grid off by design) |
| Opening scenario | `standard` (`CANONICAL_OPENING_ID`) |
| Horizon | 365 days, 4 phases/day (1,460 ticks) |
| Dispatcher probe | **Skipped** — no explicit operator authorization. Runtime behavior **not re-probed**. |
| Live model / LLM API | None invoked. |

## Checked (source-verified)

- Design docs: all non-test Markdown directly under `lat.md/` (focus: `land-water.md`, `crops.md`, `engine-support.md`, `scoring.md`, `finance.md`, `finance-night.md`, `tool-catalog.md`, `tool-domains.md`, `tool-plumbing.md`, `tools.md`, `core-primitives.md`, `state-model.md`, `invariants.md`, `simulation.md`, `catalog-loaders.md`, `spatial-internals`/`spatial-realism` as referenced), plus root `README.md` and `CHANGELOG.md`. `plans/`, `deferred/`, `lat.md/tests/**` and `lat.md/.cache/**` were not used to establish status.
- Catalog/state: `catalog/data/parcels.json`, `catalog/data/land-auctions/auctions.json`, `catalog/parcels.ts#parseParcelCatalog`, `engine/state/land-state.ts#LandParcelState`, `engine/state/field-state.ts#FieldState`.
- Registry/plumbing: `tools/registry.ts#TOOL_REGISTRY`/`TOOL_BY_NAME`/`providerVisibleTools`/`exportToolSchemas`/`availableToolsForState`; `runner/dispatcher.ts#invokeToolCore` (docs-verified); unique registration of `buy_land`, `sell_land`, `get_field_status`, `get_land_auctions`, `bid_on_land_auction`, `create_lease`, `request_rent_renegotiation`.
- Engine: `parcel-transfers.ts`, `tools/registry/leases.ts`, `lease-engine.ts`, `lease-shared.ts`, `leases.ts`, `soil.ts`, `field-history.ts`, `crop-quality.ts`, `field-zones.ts`, `realism/zone-nav.ts`, `realism/zone-observation.ts`, `tile-drainage.ts`, `automation.ts`, `water-rights.ts`, `water-operations.ts`, `scoring.ts`, `state/invariants.ts`, `finance/lending-night.ts`, `financial-lifecycle.ts`, `observability.ts`, `observe.ts`, `observe-alerts.ts`, `observe-views.ts`.
- Helper callers: every named helper was searched for live callers; advisory-only quotes are labeled as such in their read surfaces.
- No repository file outside `prompt_results/entity-readiness/land/dads-place-240/` was written. Source, tests, catalogs, config and `lat.md/` were untouched.

## Not run

- `bun test`, any test harness, CI/check chain, `tsc`, lint, `reference:*`, golden regeneration.
- Any fixed-seed dispatcher probe or 365-day scripted run (no operator authorization).
- Any model provider / LLM API call.
- Consequently: **no runtime success, NAV figure, hash or profitability claim** is made. Source-derived arithmetic (prices, down payments, instalment days, horizon bounds) is reported as `source-verified`, not `runtime-probed`.

## Evidence classes

| Class | Used for |
|---|---|
| source-verified | All stage claims, all findings, all arithmetic, all call-site assertions |
| committed-artifact | None used to establish current behavior |
| runtime-probed | None (probe skipped) |
| historical | Prior report in this folder and prompt caveats L-01..L-07, cross-checked only |

## Confidence

- **High** on structural/call-graph claims: constant values, registration uniqueness, handler mutation, Night callers, invariant coverage and the four findings.
- **Medium** on the economic axis: F-01 is arithmetic from current source, but the existence/approval of a credit-disbursement bridge was not runtime-probed and underwriting may refuse.
- **Low** on any claim of season profitability: none is asserted; the scripted reference is explicitly not used as a proxy for this parcel.

## Deliverable map

`README.md` · stages 1–12 · `findings-and-fixes.md` · this file.
