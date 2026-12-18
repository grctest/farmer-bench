# Verification and limits — `irrigated_120`

## Persona / evidence record

| Field | Value |
|---|---|
| Seed | `1` (fixed, recorded; no authorized probe) |
| Ruleset | `realism_v1` (`engine/run-config.ts#resolveRunConfig` resolves the single ruleset) |
| Opening scenario | `standard` (`engine/state/opening-scenarios.ts#CANONICAL_OPENING_ID`) |
| Horizon | 365 days / 1,460 ticks (`core/calendar.ts`) |
| Runtime | **Not re-probed** — no fixed-seed public-dispatcher probe was authorized; source-only audit |

## Source files read (current working tree)

- Design docs: all non-test `lat.md/*.md` read (primary: land-water, crops, engine-support, scoring, finance, finance-night, tool-catalog, tool-domains, tool-plumbing, core-primitives, state-model, invariants, simulation, scheduler, spatial-realism, state-seams, weather, precision-agronomy, error-model) plus root `README.md` and `CHANGELOG.md`.
- Catalog: `catalog/data/parcels.json`, `catalog/data/land-auctions/auctions.json`, `catalog/parcels.ts#parseParcelCatalog`.
- Land/state: `engine/state/land-state.ts`, `engine/state/field-state.ts`, `engine/parcel-transfers.ts`, `engine/state/invariants.ts#assertLand`, `engine/state/invariants-advanced-systems.ts`.
- Leases/auction: `engine/lease-engine.ts`, `engine/leases.ts`, `engine/lease-shared.ts`, `engine/finance/obligations-night.ts`, `tools/registry/leases.ts`, `tools/registry/land-auctions.ts`, `tools/input-schema-fallbacks.json`.
- Soil/field/history/zones: `engine/soil.ts`, `engine/field-history.ts`, `engine/field-zones.ts`, `engine/crop-zones.ts`, `engine/crop-quality.ts#ROTATION_INTERVAL_YEARS`, `engine/realism/zone-nav.ts`, `engine/realism/zone-observation.ts`, `engine/scoring.ts#zoneCropValues caller`.
- Water/drainage: `engine/water-rights.ts`, `engine/water-operations.ts`, `engine/tile-drainage.ts`, `engine/agronomy-field-weather.ts`, `tools/registry/water.ts`, `tools/registry/field-work-irrigation-gates.ts`, `tools/registry/infrastructure.ts`, `tools/registry/field-work.ts#install_tile`.
- Scoring/observation/registry: `engine/scoring.ts`, `engine/observe-alerts.ts`, `engine/observe-views.ts`, `tools/registry/observability.ts#get_field_status`, `tools/registry.ts#TOOL_REGISTRY/#availableToolsForState/#exportToolSchemas`, `tools/registry-types.ts#normalizeToolArgKeys`, `engine/tax.ts#applyPendingLandSaleGains`.
- Prior report in the target folder was read as a historical lead only.

## What was verified

- `irrigated_120` loads once: 120 acres, A+, `irrigation_pivot`, 680,000¢/acre purchase basis, no annual rent row, not a starting lease; `parseParcelCatalog` enforces unique ids, a 40-acre starting lease and at least one of rent/purchase price.
- Every named helper/constant from the prompt was located in current source and its callers checked. Lease notice/renewal/renegotiation helpers are live (not dead/advisory-only per the prompt's source-current note).
- Every public tool in scope (`get_field_status`, `get_land_auctions`, `bid_on_land_auction`, `buy_land`, `sell_land`, `install_tile`, `repair_tile`, `irrigate_field`, `repair_burst_pipe`, `get_lease_status`, `give_lease_notice`, `set_field_setbacks`, `buy_water_right`) has exactly one registry entry; `buy_land` declares both `parcelId`/`parcel_id` required alternatives.
- `computeNav` counts owned parcels at `marketValueCents`, leased parcels only via contracted rent; soil quality is a live ±NAV adjustment; zoned stands reach NAV via `zoneCropValues`; sale posts once, removes parcel/field, honours the lien guard and ignores caller pricing.
- Five findings were derived (2 High, 2 Medium, 1 Low), each with an exact file/symbol fix and positive/negative regression scenarios in `findings-and-fixes.md`.

## Not run

- No `bun test`, check chain, CI gate, or test harness of any kind (operator prohibition).
- No `lat locate` semantic search (direct source reads used instead).
- No live model provider / LLM API call.
- No dispatcher probe (no operator authorization); **runtime behavior was not re-probed**. All findings are **source-verified**; the day-250 lease-window impossibility (F4) is source-derived arithmetic, not a runtime observation.
- No source, test, catalog, config or `lat.md/` file was modified; only the 15 report markdown files in this folder were written.

## Evidence classes

| Class | Used for |
|---|---|
| source-verified | All stage claims and all five findings |
| committed-artifact | None relied upon for current status |
| runtime-probed | None (no authorization) |
| historical | Prior folder's LAND-A…LAND-E and the prompt's L-xx/IR-01 caveats, cross-checked against today's `src/` |

## Confidence

- High on F1, F2, F3, F5 (direct file/symbol reads with callers confirmed).
- Medium-high on F4 (source arithmetic: auction window 250–265 vs 365-day horizon and planted-crop maturity; no runtime confirmation).
- Low on economics: no authorized fixed-seed run; technical support and economic viability are reported separately and no profitability claim is made.
