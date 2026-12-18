# River bottom 80 (`river_bottom_80`) — parcel readiness audit

Prompt: `prompts/plan-prompt/land-02-river-bottom-80.md`. Re-run from **current source** (`src/` re-derived 2026-12-18). Prior folder contents (snapshot `04d291f4c`) were used only as historical leads.

## Verdict

| Axis | Verdict |
|---|---|
| Overall | **Partially functional** |
| Technical support | **Partially functional** — identity, price, soil, drainage, rotation, zones, auctions, observation and sale/settlement are live; acquisition-created fields drop the persisted `flood_risk` feature and the parcel↔field invariant does not catch it. |
| Economic viability | **Not verifiable** — no authorized fixed-seed dispatcher probe; no runtime profitability claim. |

Persona record (adopted for this audit): fixed seed **`1`**, default/standard ruleset, opening scenario **`standard`**, horizon **365 days** (4 phases/day, 1,460 ticks). Runtime was **not re-probed** (fixed-seed dispatcher probe skipped per operator instruction); all claims are **source-verified** or **committed-artifact**, with prior findings cross-checked as **historical**.

## Evidence classes used

- **source-verified** — derived from current `src/` symbols and callers.
- **committed-artifact** — `docs/reference/tools/leases-8.json` (tool schema) and catalog JSON.
- **runtime-probed** — none.
- **historical** — prior findings LAND-A…E / L-01…L-06 / RB-01, re-derived rather than trusted.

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

`src/farmbench/catalog/data/parcels.json` · `src/farmbench/catalog/parcels.ts#parseParcelCatalog` · `src/farmbench/engine/state/land-state.ts#LandParcelState` · `src/farmbench/engine/state/field-state.ts#FieldState` · `src/farmbench/engine/parcel-transfers.ts` · `src/farmbench/engine/lease-engine.ts` · `src/farmbench/engine/soil.ts` · `src/farmbench/engine/field-history.ts` · `src/farmbench/engine/field-zones.ts` · `src/farmbench/engine/tile-drainage.ts` · `src/farmbench/engine/scoring.ts#computeNav` · `src/farmbench/tools/registry/leases.ts` · `src/farmbench/tools/registry/land-auctions.ts` · `src/farmbench/tools/registry/observability.ts`.
