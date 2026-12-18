# Verification and limits — `river_bottom_80`

## Scope and persona

- Entity: single parcel `river_bottom_80` (80 ac, soil class A, `flood_risk`, 520,000¢/acre, `starting_lease: false`).
- Persona: seed `1`, default/standard ruleset, `standard` opening scenario, 365-day horizon (4 phases/day, 1,460 ticks). The parcel is treated as productive/financial state, not a land-expansion strategy.
- Work was source-first: design docs and current `src/` were read before consulting the prior folder; the prior folder was used only as historical leads.

## Checked (source-verified)

- Design docs: all non-test Markdown under `lat.md/` read; focus on `land-water.md`, `crops.md`, `engine-support.md`, `scoring.md`, `finance.md`, `finance-night.md`, `tool-catalog.md`, `tool-domains.md`, `tool-plumbing.md`, `tools.md`, `core-primitives.md`, `state-model.md`, `invariants.md`, `simulation.md`, plus root `README.md` and `CHANGELOG.md`.
- Catalog/state: `catalog/data/parcels.json`, `catalog/parcels.ts#parseParcelCatalog`, `catalog/data/land-auctions/auctions.json`, `engine/state/land-state.ts#LandParcelState`, `engine/state/field-state.ts#FieldState`, `engine/scenario.ts:714`.
- Transfers/leases: `engine/parcel-transfers.ts` (all named helpers and constants), `engine/lease-engine.ts` (create/split/rent/crop-share/auction/renegotiation/renewal/expiry), `engine/lease-shared.ts`, `engine/leases.ts`, `engine/finance/lending-night.ts`, `engine/finance/obligations-night.ts`, `engine/finance-system.ts`, `engine/tax.ts#applyPendingLandSaleGains/#postLandSaleGain`.
- Soil/history/zones/drainage: `engine/soil.ts`, `engine/field-history.ts`, `engine/field-zones.ts`, `engine/realism/zone-nav.ts`, `engine/realism/zone-observation.ts`, `engine/tile-drainage.ts`, `engine/agronomy.ts`, `engine/water-rights.ts`, `engine/water-operations.ts`, `engine/crop-zone-commit.ts`.
- Scoring/invariants/observation: `engine/scoring.ts#computeNav/#environmentalQualityBreakdown/#cropAssetValues/#landMarketValueCents`, `engine/state/invariants.ts#assertLand`, `engine/state/invariants-extra.ts`, `engine/observe.ts#buildObservation`, `engine/observe-alerts.ts`, `engine/observe-views.ts` (`MAX_OBSERVED_NOTICES`, `NEAR_TERM_DEADLINE_DAYS`).
- Tool surface: `tools/registry.ts#TOOL_REGISTRY/#availableToolsForState/#providerVisibleTools/#exportToolSchemas/#REQUIRED_TOOL_ARGS`, `tools/input-schema-fallbacks.ts`, committed manifest `docs/reference/tools/leases-8.json`, `tools/registry/leases.ts` (`buy_land`, `sell_land`, `get_lease_status`), `tools/registry/land-auctions.ts` (`get_land_auctions`, `bid_on_land_auction`, renegotiation), `tools/registry/observability.ts#get_field_status`, `tools/registry/infrastructure.ts`, `tools/registry/field-work.ts#install_tile`, `tools/registry/water.ts`.
- Caller search: `grep` over `src/` for every named helper to confirm live callers vs advisory-only quote callers.

## Not run (per operator constraint)

- No `bun test`, no check chain, no CI check, no live model provider.
- No fixed-seed dispatcher probe; runtime behavior was **not re-probed**. A source-only audit may establish a defect or an arithmetic impossibility, but it does not prove a dispatcher path succeeds.
- No source, test, catalog, config or `lat.md/` file was modified. Only the files in `prompt_results/entity-readiness/land/river-bottom-80/` were written.

## Evidence classes

| Class | Used for |
|---|---|
| source-verified | All stage claims, all three findings, all "resolved since prior audit" re-derivations |
| committed-artifact | `docs/reference/tools/leases-8.json` schema; `catalog/data/parcels.json` and `auctions.json` values |
| runtime-probed | none |
| historical | Prior LAND-A…E / L-01…L-06 / RB-01, cross-checked against today's source rather than accepted as open |

## Confidence

- High on RB-01 (both acquisition constructors omit `parcelFeatures`; catalog fallback mitigates agent-visible behavior), LAND-D (`assertLand` body), and the resolved-helper claims (explicit call sites).
- Medium on L-04 (source asymmetry confirmed; practical lag depends on the tool-layer zone fan-out, not re-probed).
- Low on economics: no authorized probe; profitability of this parcel is not evidenced by the scripted reference.

## Resolved since prior audit (summary)

1. Auction constants are published via `LEASE_AUCTION_PRICING` (prior L-01).
2. Lease notice/renewal/renegotiation and crop-share settlement have live Night/tool callers (prior "dead helper" caveat).
3. `get_land_auctions` publishes soil class, features, reserve, neighbour bids and window (prior LAND-C).
4. Advisory-only land/lease quote helpers match their documentation (prior LAND-E / L-05).
5. Capital gain is a bounded revaluation and financed purchase enforces the 80% LTV floor (current-implementation notes).
6. Zoned stands reach NAV through `zoneCropValues` (current-implementation notes).
7. Setback authority is bounded and live (`MAX_FIELD_SETBACK_M`, `fieldSetbackDistancesFromFeatures`, `withFieldSetbacks`).
