# Irrigated 120 (`irrigated_120`) — parcel readiness audit

Prompt: `prompts/plan-prompt/land-04-irrigated-120.md`. Snapshot `04d291f4c`.

## Verdict

| Axis | Verdict |
|---|---|
| Overall | **Partially functional** |
| Technical support | **Partially functional** — A+ soil, pivot-capable water tools, winterisation/burst-pipe seam, history, zones, drainage and sale paths exist; a bought parcel drops `irrigation_pivot`, so engine pivot service can be lost. |
| Economic viability | **Not verifiable** — no authorized fixed-seed run. |

Persona record: seed `1`, default ruleset, opening scenario `standard`, horizon 365 days. No probe run; runtime **not re-probed**.

## Documents

[stage-1-identity-catalog-discovery.md](stage-1-identity-catalog-discovery.md) · [stage-2-acquisition-and-tenure.md](stage-2-acquisition-and-tenure.md) · [stage-3-lease-terms-and-renewal.md](stage-3-lease-terms-and-renewal.md) · [stage-4-soil-state-and-quality.md](stage-4-soil-state-and-quality.md) · [stage-5-field-condition-and-trafficability.md](stage-5-field-condition-and-trafficability.md) · [stage-6-crop-history-and-rotation.md](stage-6-crop-history-and-rotation.md) · [stage-7-spatial-zones.md](stage-7-spatial-zones.md) · [stage-8-drainage-and-water.md](stage-8-drainage-and-water.md) · [stage-9-auction-and-neighbours.md](stage-9-auction-and-neighbours.md) · [stage-10-observation-and-alerts.md](stage-10-observation-and-alerts.md) · [stage-11-sale-capital-gain-lien.md](stage-11-sale-capital-gain-lien.md) · [stage-12-profit-invariants-repeatability.md](stage-12-profit-invariants-repeatability.md) · [findings-and-fixes.md](findings-and-fixes.md) · [verification.md](verification.md)

## Key source anchors

`src/farmbench/catalog/data/parcels.json` · `src/farmbench/engine/water-rights.ts#parcelSupportsIrrigation` · `src/farmbench/engine/water-operations.ts` · `src/farmbench/engine/tile-drainage.ts` · `src/farmbench/engine/soil.ts` · `src/farmbench/engine/lease-engine.ts` · `src/farmbench/tools/registry/leases.ts` · `src/farmbench/tools/registry/land-auctions.ts` · `src/farmbench/tools/registry/water.ts` · `src/farmbench/engine/scoring.ts#computeNav`.
