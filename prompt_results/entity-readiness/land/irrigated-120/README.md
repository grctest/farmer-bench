# Irrigated 120 (`irrigated_120`) — entity-readiness audit

Prompt: `prompts/plan-prompt/land-04-irrigated-120.md`. Re-audited source-first against the current working tree (no new fixed-seed dispatcher probe; no tests run).

## Persona record

| Field | Value |
|---|---|
| Seed | `1` (fixed, recorded only; no authorized probe) |
| Ruleset | `realism_v1` (the single ruleset resolved by `engine/run-config.ts#resolveRunConfig`) |
| Opening scenario | `standard` (`engine/state/opening-scenarios.ts#CANONICAL_OPENING_ID`) |
| Horizon | 365 days / 1,460 ticks (`core/calendar.ts#DAYS_PER_CROP_YEAR`, `#TICKS_PER_CROP_YEAR`) |
| Runtime | **Not re-probed** — operator did not authorize a fixed-seed dispatcher probe; all claims are source-derived |

## Verdict

| Axis | Verdict |
|---|---|
| **Overall** | **Partially functional** |
| Technical support | **Partially functional** — the A+ soil, pivot-capable water/winterisation/burst seam, leases, rotation, zones, drainage, auction, observation and sale/lien paths all have live source callers; but an acquired pivot field drops `parcelFeatures` from state, the land invariant does not check parcel↔field parity, and the only lease window opens after the crop window. |
| Economic viability | **Not verifiable** — no authorized fixed-seed 365-day run. Source arithmetic proves the day-250/265 rent auction cannot yield an in-horizon crop (F4); it cannot prove profitability. |

## Findings by severity

| Severity | Count | IDs |
|---|---|---|
| Critical | 0 | — |
| High | 2 | F1 (IR-01 pivot feature), F2 (lease rent NAV liability) |
| Medium | 2 | F3 (parcel↔field invariant gap), F4 (lease window impossibility) |
| Low | 1 | F5 (catalog rent vs engine reserve disclosure) |

## Documents

- [stage-1-identity-catalog-discovery.md](stage-1-identity-catalog-discovery.md)
- [stage-2-acquisition-and-tenure.md](stage-2-acquisition-and-tenure.md)
- [stage-3-lease-terms-and-renewal.md](stage-3-lease-terms-and-renewal.md)
- [stage-4-soil-state-and-quality.md](stage-4-soil-state-and-quality.md)
- [stage-5-field-condition-and-trafficability.md](stage-5-field-condition-and-trafficability.md)
- [stage-6-crop-history-and-rotation.md](stage-6-crop-history-and-rotation.md)
- [stage-7-spatial-zones.md](stage-7-spatial-zones.md)
- [stage-8-drainage-and-water.md](stage-8-drainage-and-water.md)
- [stage-9-auction-and-neighbours.md](stage-9-auction-and-neighbours.md)
- [stage-10-observation-and-alerts.md](stage-10-observation-and-alerts.md)
- [stage-11-sale-capital-gain-lien.md](stage-11-sale-capital-gain-lien.md)
- [stage-12-profit-invariants-repeatability.md](stage-12-profit-invariants-repeatability.md)
- [findings-and-fixes.md](findings-and-fixes.md)
- [verification.md](verification.md)

## Key source anchors

`catalog/data/parcels.json#irrigated_120` · `catalog/parcels.ts#parseParcelCatalog` · `engine/state/land-state.ts#LandParcelState` · `engine/parcel-transfers.ts` · `engine/lease-engine.ts` · `engine/water-rights.ts#parcelSupportsIrrigation` · `engine/tile-drainage.ts` · `engine/soil.ts` · `engine/field-history.ts` · `engine/field-zones.ts` · `engine/realism/zone-nav.ts#zoneCropValues` · `engine/scoring.ts#computeNav` · `engine/state/invariants.ts#assertStateInvariants` · `tools/registry/leases.ts` · `tools/registry/land-auctions.ts` · `tools/registry/observability.ts#get_field_status` · `tools/registry/water.ts` · `tools/registry.ts#TOOL_REGISTRY`.
