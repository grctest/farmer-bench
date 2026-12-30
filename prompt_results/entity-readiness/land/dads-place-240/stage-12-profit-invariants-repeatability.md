# Stage 12 — Profit, invariants and repeatability

**Verdict: Partially functional (source-derived; runtime not re-probed).**
The ownership carry loop is wired end to end: purchase/finance, closing, property tax, tile and amenity investment, lease/revenue, and sale/renewal all persist and settle; NAV reconciles through `computeNav`/`computeDetailedNav`/`forcedLiquidationBreakdown`; and `assertStateInvariants` runs at night close and on snapshot reads. No fixed-seed 365-day or second-season run was executed, so runtime repeatability and economic viability are unproven (DP-12). Source arithmetic shows two economic distortions (DP-01 interest invisibility, DP-10 soil write-down).

## Evidence matrix

| Gate | Evidence | Class |
|---|---|---|
| `computeNav` / `computeDetailedNav` / `forcedLiquidationBreakdown` cover land, obligations, leases, quality | `engine/scoring.ts:1141,1486,2045` | source-verified |
| Owned parcel market value in NAV; leased contributes contracted rent only | `scoring.ts:1620-1665` | source-verified |
| Property tax accrues on day 1 at 3,700¢/owned acre/yr → 888,000¢ for dads | `engine/property-tax.ts:9-60`; `calibrated-finance.ts:452` | source-verified |
| Land mortgage: 154,713,600¢ at 6.25%, 3,650-day term; interest accrues to the excluded twin | `leases.ts:93-112`; `finance.ts:560` | source-verified (DP-01) |
| `assertStateInvariants` land/mortgage/finance checks | `state/invariants.ts:1690-1715,1839-1848` | source-verified |
| Tile/amenity investment persists in `field.drainage`/`field` and survives tick | `tile-drainage.ts`; `automation.ts` | source-verified |
| Soil, history, zones, tenure persist across a crop-year rollover (`advancePhase` day 365 → yearIndex+1) | `clock.ts#advancePhase`; `simulation#Phase clock` | source-verified |
| Year-end sale gain re-derived from persisted basis and holding period | `tax.ts:1108-1200` | source-verified |
| No fixed-seed runtime / second-season evidence | verification process | source-verified (DP-12) |

## Trace

| Element | Evidence |
|---|---|
| Public tools | `buy_land`, `install_tile`, `plant_field`, `harvest_field`, `sell_land`, `get_lease_status`, `get_land_auctions` |
| Engine mutation | state persists across `runTick` and year rollover; `assertStateInvariants` at night close |
| Night caller | finance composer (`finance-system.ts`), `lending-night.ts`, `obligations-night.ts`, `automation.ts` |
| Persisted state | `land.parcels`, `leases`, `fields`, `drainage`, `fieldHistory`, `zones`, `finance`, `ledger` |
| Observation | `buildObservation` each round; `get_nav_breakdown` (reconciled) |
| Ledger/NAV | dual-basis NAV; terminal forced-liquidation settlement posting |
| Invariants | single `assertStateInvariants` gate |

## Source-derived economics (`dads_place_240`, 365 days, cash, no crop)

| Item | cents |
|---|---|
| Purchase price + 2% closing | 193,392,000 |
| Property tax (240 ac × 3,700) | 888,000 |
| 80% LTV land mortgage | 154,713,600 |
| Mortgage interest accrued (6.25%, invisible to NAV today) | ≈ 9,669,600 |
| Fresh-loam soil-quality NAV write-down | −848,640 |
| Default tile install | 22,800,000 |
| Engine lease rent (B+ 25,533¢/ac × 240) | 6,127,920 |

**Technical support:** all twelve stages are wired at source; defects DP-01/DP-02/DP-03 are material. **Economic viability: not established** — no runtime evidence; generic reference profitability was not used as evidence.

## Findings

- **DP-01 (High)** — land-mortgage interest invisible to NAV.
- **DP-02 (Medium)** — auction purchase basis not recorded.
- **DP-03 (Medium)** — post-185 lease notice deadline.
- **DP-12 (Medium)** — no 365-day or second-season runtime probe.

