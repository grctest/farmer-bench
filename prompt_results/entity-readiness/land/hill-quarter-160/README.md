# Hill quarter 160 (`hill_quarter_160`) — source-verified entity-readiness audit

Prompt: `prompts/plan-prompt/land-03-hill-quarter-160.md`. Re-audit of current source at commit `4c62961e3` (prior report was taken from `04d291f4c` and is treated as a historical lead only). Runtime behavior was **not re-probed** (no fixed-seed dispatcher authorization); all findings are **source-verified** or **committed-artifact**.

## Verdict

| Axis | Verdict |
|---|---|
| Overall | **Partially functional** |
| Technical support | **Partially functional** — the parcel, lease, soil, history, zone, drainage, auction and sale loops are live and state-derived; a purchased quarter diverges from an auction-won quarter on stone load, and the parcel↔field invariant is incomplete. |
| Economic viability | **Not verifiable** — no authorized fixed-seed 365-day run; no entity-specific profit evidence. |

Persona record: seed `1`, default `standard` ruleset, `standard` opening scenario, 365-day horizon. The agent is considering a 160-acre soil-class-C parcel listed at 340,000¢/acre (`54,400,000¢` total, ~`55,488,000¢` with 2% closing) that is **not** in the opening farm: reachable only through `buy_land` / financed purchase or the day-250–265 `auction_hill_quarter_rent` lot. Opening cash is `10,000,000¢`; a 20%-down financed buy needs ~`11,097,600¢`, so acquisition is not available on day 1 without earnings or credit.

## Findings by severity

| Severity | Count |
|---|---|
| Critical | 0 |
| High | 0 |
| Medium | 3 |
| Low | 2 |

Top findings: (1) HQ-01 `buy_land` omits `stoneLoad`/`parcelFeatures` on the new field, so a purchased C quarter avoids the stone NAV write-down and stone dockage that an auction-won quarter bears; (2) HQ-02 `assertLand` does not assert parcel↔field existence/acres/soil-class parity; (3) HQ-03 the pre-acquisition auction read publishes soil class but not the C-class slope/erosion exposure.

## Documents

Stage 1 [identity, catalog, discovery](stage-1-identity-catalog-discovery.md) · Stage 2 [acquisition, tenure](stage-2-acquisition-and-tenure.md) · Stage 3 [lease terms, renewal](stage-3-lease-terms-and-renewal.md) · Stage 4 [soil state, quality](stage-4-soil-state-and-quality.md) · Stage 5 [field condition, trafficability](stage-5-field-condition-and-trafficability.md) · Stage 6 [crop history, rotation](stage-6-crop-history-and-rotation.md) · Stage 7 [spatial zones](stage-7-spatial-zones.md) · Stage 8 [drainage, water](stage-8-drainage-and-water.md) · Stage 9 [auction, neighbours](stage-9-auction-and-neighbours.md) · Stage 10 [observation, alerts](stage-10-observation-and-alerts.md) · Stage 11 [sale, capital gain, lien](stage-11-sale-capital-gain-lien.md) · Stage 12 [profit, invariants, repeatability](stage-12-profit-invariants-repeatability.md)

Cross-cutting: [findings-and-fixes.md](findings-and-fixes.md) · [verification.md](verification.md)

## Key source anchors

`src/farmbench/catalog/data/parcels.json` · `src/farmbench/catalog/data/land-auctions/auctions.json` · `src/farmbench/catalog/parcels.ts#parseParcelCatalog` · `src/farmbench/engine/state/land-state.ts#LandParcelState` · `src/farmbench/engine/state/field-state.ts#FieldState` · `src/farmbench/engine/parcel-transfers.ts` · `src/farmbench/engine/lease-engine.ts` · `src/farmbench/tools/registry/leases.ts#leasesToolEntries` · `src/farmbench/tools/registry/land-auctions.ts#landAuctionsToolEntries` · `src/farmbench/engine/soil.ts` · `src/farmbench/engine/field-history.ts` · `src/farmbench/engine/field-zones.ts` · `src/farmbench/engine/tile-drainage.ts` · `src/farmbench/engine/scoring.ts#environmentalQualityBreakdown` / `#computeNav` · `src/farmbench/engine/state/invariants.ts#assertLand` · `src/farmbench/tools/registry.ts#TOOL_REGISTRY` / `#invokeTool` (runner).
