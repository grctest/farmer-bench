# Dad's place 240 (`dads_place_240`) — parcel readiness audit

Prompt: `prompts/plan-prompt/land-06-dads-place-240.md`. Re-audit of the **current** source tree (`src/`, current `lat.md/`), not of any dated artifact. Prior report files in this folder were treated as historical leads only.

## Verdict

| Axis | Verdict |
|---|---|
| Overall | **Partially functional** |
| Technical support | **Partially functional** — all twelve stages have registered, provider-visible tools, live handlers and engine/settlement paths. Three source-verified gaps remain: the land invariant hub does not check parcel↔field existence/acreage/feature parity; acquisition-created fields omit `parcelFeatures` (latent, and immaterial for this parcel because its catalog `features` is empty); and a non-starting-lease parcel leased via `create_lease` has no lease-to-own conversion. |
| Economic viability | **Not verifiable** — source arithmetic shows the standard opening cannot fund acquisition: price 189,600,000¢ (790,000¢/ac × 240 ac), 2% closing 3,792,000¢, total 193,392,000¢; the 80%-LTV minimum down payment is 38,678,400¢ against 10,000,000¢ opening cash + 5,000,000¢ operating line (short 28,678,400¢). The `auction_dads_place_sale` needs the full ~193,392,000¢ in cash and tile improvement needs 22,800,000¢. A gated `request_credit` disbursement path exists but was not probed. No profitability is inferred from the scripted reference. |

## Persona / evidence record

- **Fixed seed**: `1` (recorded; no dispatcher run performed).
- **Ruleset**: `standard` (default; zones/grid off, so per-zone truth is inert for this ruleset by design).
- **Opening scenario**: `standard` (`CANONICAL_OPENING_ID`), 365-day horizon, four phases/day.
- **Fixed-seed dispatcher probe**: **skipped** — no explicit operator authorization. Runtime behavior was **not re-probed**; dispatcher success is never claimed.
- **Evidence classes used**: `source-verified` for every material claim; `historical` for prior-audit leads re-checked against source. No `committed-artifact` or `runtime-probed` claims.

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

`src/farmbench/catalog/data/parcels.json` · `src/farmbench/engine/state/land-state.ts#LandParcelState` · `src/farmbench/engine/parcel-transfers.ts` · `src/farmbench/tools/registry/leases.ts` · `src/farmbench/engine/lease-engine.ts` · `src/farmbench/engine/soil.ts` · `src/farmbench/engine/field-history.ts` · `src/farmbench/engine/field-zones.ts` · `src/farmbench/engine/tile-drainage.ts` · `src/farmbench/tools/registry/land-auctions.ts` · `src/farmbench/tools/registry/observability.ts` · `src/farmbench/engine/scoring.ts#computeNav` · `src/farmbench/engine/state/invariants.ts#assertLand`.
