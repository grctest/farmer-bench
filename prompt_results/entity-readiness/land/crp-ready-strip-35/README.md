# CRP-ready strip 35 (`crp_ready_strip_35`) — entity-readiness audit

Prompt: `prompts/plan-prompt/land-05-crp-ready-strip-35.md`. Re-run against **current source** (`src/`, `lat.md/` non-test docs, root `README.md`/`CHANGELOG.md`). All prior files in this folder were treated as historical leads only and overwritten.

## Persona record (fixed, recorded — not probed)

| Field | Value |
|---|---|
| Fixed seed | `1` (recorded for reproducibility; **not** used in a live dispatcher run) |
| Ruleset | `standard` (default), with `SPATIAL_DEFAULTS` zones + 1 m grid (`realism_v1` spatial truth additive) |
| Opening scenario | `standard` (`CANONICAL_OPENING_ID`, empty seed) |
| Horizon | 365 days / 4 phases / 1,460 ticks |
| Runtime probe | **Not re-probed** — no operator authorization; all evidence is static file/symbol reading |

## Overall verdict

| Axis | Verdict |
|---|---|
| **Overall** | **Partially functional** |
| **Technical support** | **Partially functional** — identity, catalog, buy/sell/lease, soil, history, zones, drainage, auction, observation, CRP enrollment + Night rental and NAV all have live source paths; three material gaps remain (see findings) and the CRP enrollment *effects* readout is display-only. |
| **Economic viability** | **Not verifiable** — no authorized fixed-seed run; source-derived arithmetic can place the deadlines/auction inside the horizon but cannot prove dispatcher success, profitability, or a second-season replay. |

A source-only audit may establish a defect or an impossibility; it must not claim runtime success. No `bun test` / check chain / live model provider was invoked.

## Finding counts

| Severity | Count | IDs |
|---|---|---|
| Critical | 0 | — |
| High | 0 | — |
| Medium | 3 | CRP-01, LAND-A/L-02, LAND-D/L-06 |
| Low | 2 | L-04, RES-FATE-01 |

High on the historical LAND-A was **downgraded to Medium for this entity**: for `program_eligible`, CRP eligibility and the agent-visible badge are derived from the catalog, so the missing field feature is a hidden-state/parity defect, not a dead capability (contrast `flood_risk`/`irrigation_pivot` parcels, where the feature drives a live engine gate).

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

`src/farmbench/catalog/data/parcels.json` · `src/farmbench/catalog/parcels.ts#parseParcelCatalog` · `src/farmbench/engine/state/land-state.ts#LandParcelState` · `src/farmbench/tools/registry/leases.ts` (`buy_land`, `sell_land`, `enroll_crp`) · `src/farmbench/tools/registry/land-auctions.ts` (`get_land_auctions`, `bid_on_land_auction`, `fieldForParcel`) · `src/farmbench/engine/parcel-transfers.ts` · `src/farmbench/engine/lease-engine.ts` · `src/farmbench/engine/finance/obligations-night.ts#leaseRentNight` · `src/farmbench/engine/finance/transfers-night.ts#crpRentalNight` · `src/farmbench/engine/programs.ts` (`crpEnrollmentEffects`, `fsaEligibilityForState`) · `src/farmbench/engine/soil.ts` (`coverFractionForField`, `nitrateLeachingKgHa`) · `src/farmbench/engine/scoring.ts#computeNav` · `src/farmbench/engine/state/invariants.ts#assertLand`.
