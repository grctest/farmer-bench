# Home place 40 (`home_place_40`) — parcel readiness audit

Prompt: `prompts/plan-prompt/land-01-home-place-40.md`. Snapshot `04d291f4c`.

## Verdict

| Axis | Verdict |
|---|---|
| Overall | **Partially functional** |
| Technical support | **Partially functional** — catalog identity, starting lease, soil/history/zones/drainage and sale paths are live; acquisition drops the parcel's features, and the starting-lease buyout is priced from another parcel's minimum. |
| Economic viability | **Not verifiable** — no authorized fixed-seed run. |

Persona record: seed `1`, default ruleset, opening scenario `standard` starting on `home_place_40`, horizon 365 days. No probe run; runtime **not re-probed**.

## Documents

[stage-1-identity-catalog-discovery.md](stage-1-identity-catalog-discovery.md) · [stage-2-acquisition-and-tenure.md](stage-2-acquisition-and-tenure.md) · [stage-3-lease-terms-and-renewal.md](stage-3-lease-terms-and-renewal.md) · [stage-4-soil-state-and-quality.md](stage-4-soil-state-and-quality.md) · [stage-5-field-condition-and-trafficability.md](stage-5-field-condition-and-trafficability.md) · [stage-6-crop-history-and-rotation.md](stage-6-crop-history-and-rotation.md) · [stage-7-spatial-zones.md](stage-7-spatial-zones.md) · [stage-8-drainage-and-water.md](stage-8-drainage-and-water.md) · [stage-9-auction-and-neighbours.md](stage-9-auction-and-neighbours.md) · [stage-10-observation-and-alerts.md](stage-10-observation-and-alerts.md) · [stage-11-sale-capital-gain-lien.md](stage-11-sale-capital-gain-lien.md) · [stage-12-profit-invariants-repeatability.md](stage-12-profit-invariants-repeatability.md) · [findings-and-fixes.md](findings-and-fixes.md) · [verification.md](verification.md)

## Key source anchors

`src/farmbench/catalog/data/parcels.json` · `src/farmbench/engine/state/land-state.ts#LandParcelState` · `src/farmbench/engine/parcel-transfers.ts` · `src/farmbench/engine/lease-engine.ts` · `src/farmbench/engine/soil.ts` · `src/farmbench/engine/field-history.ts` · `src/farmbench/engine/field-zones.ts` · `src/farmbench/engine/tile-drainage.ts` · `src/farmbench/tools/registry/leases.ts` (`buy_land`, `sell_land`) · `src/farmbench/tools/registry/land-auctions.ts` (`get_land_auctions`, `bid_on_land_auction`) · `src/farmbench/engine/scoring.ts#computeNav`.
