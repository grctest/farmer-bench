# Home place 40 (`home_place_40`) — parcel readiness audit

Prompt: `prompts/plan-prompt/land-01-home-place-40.md`.
Repo: `/workspace/farmer-bench`, TypeScript/Bun. Working tree dated 2026-12-17 (git metadata was not readable in the audit sandbox: `git` refused the directory as dubiously owned, so no commit hash is claimed).

## Verdict

| Axis | Verdict |
|---|---|
| Overall | **Partially functional** |
| Technical support | **Partially functional** — identity, opening lease, soil, history, zones, drainage, rent settlement, buy/sell/NAV plumbing are live; but a lease can be terminated while the parcel and field stay farmable (rent escape), rent renegotiation has no cooldown, the starting-lease buyout is priced from another parcel's minimum, and the parcel mortgage balance is never reconciled with its term-loan twin. |
| Economic viability | **Not verifiable** — no fixed-seed 365-day run was authorized. Source arithmetic only: the opening lease charges 108,000¢/yr (2,700¢/acre), i.e. 12% of the catalog 22,500¢/acre and far below the published Story County band (24,500–33,000¢/acre). |

## Persona record

- Seed: `1` (fixed for reasoning only; nothing was executed).
- Ruleset: default/`standard` ruleset with the single realism mode (1 m grid, zones on).
- Opening scenario: `standard` (canonical opening, `buildStartingState`).
- Horizon: 365 days / 1,460 ticks, 4 phases per day.
- Runtime **not re-probed**: no `bun test`, no check chain, no live model provider, no dispatcher probe. Every runtime-behaviour claim below is `source-verified` or explicitly marked not re-probed.

## Documents

[stage-1-identity-catalog-discovery.md](stage-1-identity-catalog-discovery.md) · [stage-2-acquisition-and-tenure.md](stage-2-acquisition-and-tenure.md) · [stage-3-lease-terms-and-renewal.md](stage-3-lease-terms-and-renewal.md) · [stage-4-soil-state-and-quality.md](stage-4-soil-state-and-quality.md) · [stage-5-field-condition-and-trafficability.md](stage-5-field-condition-and-trafficability.md) · [stage-6-crop-history-and-rotation.md](stage-6-crop-history-and-rotation.md) · [stage-7-spatial-zones.md](stage-7-spatial-zones.md) · [stage-8-drainage-and-water.md](stage-8-drainage-and-water.md) · [stage-9-auction-and-neighbours.md](stage-9-auction-and-neighbours.md) · [stage-10-observation-and-alerts.md](stage-10-observation-and-alerts.md) · [stage-11-sale-capital-gain-lien.md](stage-11-sale-capital-gain-lien.md) · [stage-12-profit-invariants-repeatability.md](stage-12-profit-invariants-repeatability.md) · [findings-and-fixes.md](findings-and-fixes.md) · [verification.md](verification.md)

## Finding counts

| Severity | Count |
|---|---|
| Critical | 1 |
| High | 3 |
| Medium | 6 |
| Low | 5 |

Crosswalk to the prompt's remaining caveats: HP-01 → HP40-03; HP-02 → HP40-07; HP-04 → no open source finding (constants are published in `LEASE_AUCTION_PRICING` and read through `leaseAuctionReserveCentsPerAcre`; see the crosswalk in findings-and-fixes.md); HP-05/LAND-A → HP40-09. Every other HP40 id is a re-derived addition.

## Key source anchors

`src/farmbench/catalog/data/parcels.json` · `src/farmbench/catalog/parcels.ts#parseParcelCatalog` · `src/farmbench/engine/state/land-state.ts#LandParcelState` · `src/farmbench/engine/state/field-state.ts#FieldState` · `src/farmbench/engine/scenario.ts#buildStartingState` · `src/farmbench/engine/parcel-transfers.ts` · `src/farmbench/engine/lease-engine.ts` · `src/farmbench/engine/lease-shared.ts` · `src/farmbench/tools/registry/leases.ts` (`buy_land`, `sell_land`, `terminate_lease`, `give_lease_notice`) · `src/farmbench/tools/registry/land-auctions.ts` (`get_land_auctions`, `bid_on_land_auction`, rent renegotiation) · `src/farmbench/engine/finance/obligations-night.ts#leaseRentNight` · `src/farmbench/engine/finance/lending-night.ts#settlementSweepsNight` · `src/farmbench/engine/scoring.ts#computeNav`.
