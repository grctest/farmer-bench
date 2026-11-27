# Stage 02 — Acquisition and tenure

Entity: **river bottom 80** (`river_bottom_80`). Source-only audit. No dispatcher probe, no `bun test`, no `bun run check`, no live model provider. Declared frame: catalog opening from `buildStartingState`, four phases, 365-day horizon, 4-season history bound; no seed evidence was used and no runtime success is claimed. Evidence classes: source-verified (current code), committed-artifact (dated catalog/data), runtime-probed (none here), historical (prior reports/CHANGELOG only).

**Stage verdict: Partially functional**. Stage-specific findings: F-01, F-02, F-09.

## Evidence matrix

| # | Claim checked | Source (file#symbol) | Evidence class | Result |
|---|---------------|----------------------|----------------|--------|
| 1 | parcelClosingCostsCents uses PARCEL_CLOSING_COST_PCT=2 | `engine/parcel-transfers.ts#parcelClosingCostsCents` | source-verified | PASS |
| 2 | buy_land posts cash/land once and flips tenure to owned | `tools/registry/leases.ts#buy_land` | source-verified | PASS (non-starting parcels) |
| 3 | sell_land quotes from state, honours lien, removes parcel once | `tools/registry/leases.ts#sell_land` | source-verified | PASS |
| 4 | Owned land earns marketValueCents in NAV; leased contributes rent liability | `engine/scoring.ts#landMarketValueCents; #contractedLeaseRentCents` | source-verified | PASS |
| 5 | Capital gain is non-zero in the season path | `engine/parcel-transfers.ts#parcelSaleQuoteCents; leases.ts#buy_land` | source-verified | FAIL — F-02 |
| 6 | mortgageBalanceCents has a live writer | `engine/state/land-state.ts#mortgageBalanceCents` | source-verified | FAIL — F-02 |
| 7 | Starting-lease parcel can be bought out | `tools/registry/leases.ts#buy_land l.466` | source-verified | FAIL — F-01 |

## Full trace — TOOL_REGISTRY → schema → availability → handler → engine mutation → scheduler/Night → observation → ledger/NAV → invariants

1. TOOL_REGISTRY: buy_land/sell_land in tools/registry/leases.ts, domain leases, phase M/A/E; single entries; dry-run wrapper applied by domain.
2. Schema: input-schema-fallbacks.json#buy_land/#sell_land; REQUIRED_TOOL_ARGS covers bid/lease but not buy_land (F-09).
3. Availability: cash and catalog context required; NOT_FOR_SALE for null purchase price, ALREADY_HELD for held parcels.
4. Handler: buy_land computes price+2% closing, posts land/cash, appends owned parcel and a fresh field with createSoil; sell_land lien guard then owner-only, ignores caller prices.
5. Engine mutation: parcel-transfers.ts#parcelClosingCostsCents/#parcelCostBasisCents/#parcelSaleQuoteCents/#parcelSaleNetCashCents/#parcelCapitalGainCents.
6. Scheduler/Night: land value/mortgage have no Night writer; rent liability settles in finance/lending-night.ts.
7. Observation: parcel state visible through observe-views land rows; sale quote data returned in tool result.
8. Ledger/NAV: one balanced posting per buy/sell; scoring.ts#landMarketValueCents and forcedLiquidationBreakdown count owned land at 0.9 haircut.
9. Invariants: state/invariants.ts rejects owned parcel missing marketValueCents and leased parcel with mortgage > 0.

## Entity-specific notes

River-bottom note: Purchase requires full cash; no mortgage writer (F-02).
Non-starting parcels close once; the starting lease cannot be converted to owned and capital gain is structurally zero.

## Stage findings

- **F-01** (Critical) — Starting parcel home_place_40 has no buy/sell tenure flip
- **F-02** (High) — Capital-gain path is structurally zero and land mortgage is never written
- **F-09** (Low) — buy_land exported schema omits handler alias and required id

See `../findings-and-fixes.md` for severity, exact fix and positive/negative regression scenarios. No runtime success is claimed; runtime-probed evidence is absent by operator instruction.
