# Stage 12 — Profit, invariants and repeatability

## Scope

Reconcile a fixed-seed 365-day ownership of `irrigated_120` through purchase or rent, closing
costs, tile and amenity investment, rent/revenue and sale or renewal, then repeat a second season
to prove soil, history, zone and tenure persist and `assertStateInvariants` holds. Report technical
support and economic viability separately; do not infer profitability from the scripted reference.

## Evidence matrix

| Gate | Result | Evidence | Class |
|---|---|---|---|
| Fixed-seed determinism | pass | `core/rng.ts#uniform` is stateless (seed, stream, day, phase, index); `core/calendar.ts#DAYS_PER_CROP_YEAR = 365`, `PHASES_PER_DAY = 4`; `simulation#Determinism` | source-verified |
| Horizon and phase clock | pass | `clock.ts#PHASE_WINDOWS` 4 phases/day; `facade.ts#endPhase` → `tick.ts#runTick`; `state/invariants.ts#assertStateInvariants` at night (`facade.ts` 221/281/337/386) | source-verified |
| Purchase reconciliation | pass (source arithmetic) | `buy_land`: price 680,000×120 = 81,600,000; closing 2% = 1,632,000; total **83,232,000**; financed min down payment 20% = **16,646,400**; `land` asset +83,232,000, cash/term_loan −83,232,000 → NAV unchanged at purchase | source-verified + arithmetic |
| Rent reconciliation | pass (source arithmetic) | `leaseAuctionReserveCentsPerAcre` = 24,371¢/ac at cycle 1; default-neighbour clearing bid ≈ **26,423¢/ac** → annual rent ≈ **3,170,760¢**; installments split 50/50 (day 1 and 215); auction first installment posted once at win | source-verified + arithmetic |
| Horizon feasibility of auction route | **defect** | `auction_irrigated_120` opens day 250, closes day 265; no spring planting (`corn` ≈ run days 45–66) is possible after the award in a 365-day run — **IR-03**; the only early route is `create_lease` (IR-04) | committed-artifact + source-verified |
| Soil persists across the year | pass | `field.soil` persisted on `FieldState`; `createSoil` at acquisition; soil water/N/pH updated nightly; invariants validate | source-verified |
| History persists across the year | pass | `fieldHistory` bounded 4 seasons; yearIndex recorded; `withFieldHistoryOncePerCropYear` idempotent | source-verified |
| Zone state persists | pass | `field.zones`, `zoneHistories`, `zoneSoils` persisted; `assertFieldZones` and invariant checks | source-verified |
| Tenure persists | pass | `LandParcelState.tenure` plus lease agreement; sale removes both; re-acquisition creates a fresh lease/owned row | source-verified |
| Water/tile state persists | pass | `field.drainage` (tile/condition/blowout/outlet), `state.water` rights/wells/irrigationEvents, `winterisedYearIndex`/`burstUntilDay` | source-verified |
| Invariant hub covers land/leases/drainage/history | pass | `assertLand`, `assertLeaseRentObligations`, `assertDrainageState`, `assertHistoryAndGradedLots`, `assertNonNegative`, `assertUniqueIds` in `STATE_INVARIANT_DOMAINS` | source-verified |
| Invariant reconciles parcel mortgage & features | **gap** | no check that `parcel.mortgageBalanceCents` matches the land mortgage loan balance (IR-02 would be caught), nor that catalog features are carried on the field (IR-01) — **L-06** | source-verified |
| Second-season repeatability | not probed | source-level design supports yearIndex rollover (`advancePhase` rolls day 365 into yearIndex+1, `calendar.ts`), lease renewal at day 185, `expireRentRenegotiations` annual window; **no runtime run was performed** | source-verified only |
| Per-parcel P&L | audit gap | no per-parcel realized profit line; `computeDetailedNav` prorates NAV by zones/lots/heads, not land parcels — **L-03 (carried)** | source-verified |

## Trace

- **Public tools (full loop)**: `get_land_auctions` → `bid_on_land_auction` / `buy_land` /
  `create_lease` → `buy_water_right` → `irrigate_field` / `schedule_irrigation` →
  `plant_field` / `harvest_field` → `install_tile` (optional) → `winterise_irrigation` →
  `give_lease_notice` / `request_rent_renegotiation` → `sell_land` / renew.
- **Engine mutation**: parcels, fields (soil/history/zones/drainage/water), leases, ledger, finance.
- **Scheduler / Night**: agronomy (soil/weather/drainage), labor (water ops), finance (rent, interest,
  renewals, tax), invariant hub at night.
- **Persisted state**: see stages 1–11; `assertStateInvariants` runs every night (and on snapshot reads).
- **Observation**: `get_field_status`, `get_land_auctions`, `get_lease_status`, `get_nav_breakdown`,
  `get_upcoming_obligations`.
- **Ledger / NAV**: `computeNav` (holding) and `forcedLiquidationBreakdown` (0.9 land haircut);
  `computeDetailedNav` reconciliation; `land` + `environmentalQuality` + `fieldTileNav` + `obligations`.
- **Exact symbols**: `engine/scoring.ts#computeNav`, `#computeDetailedNav`,
  `#forcedLiquidationBreakdown`; `engine/state/invariants.ts#assertStateInvariants`;
  `engine/calendar` constants; `engine/facade.ts#endPhase`.

## Technical support vs economic viability

- **Technical support:** the single-parcel loop is implemented in source: identity → acquisition →
  soil/history/zones/drainage/water → auction/renewal → observation → sale/NAV → invariants.
  Open defects are concentrated in acquisition identity (IR-01, IR-06), financed liability
  (IR-02), the auction window/route (IR-03/IR-04/IR-05) and the invariant gap (L-06).
- **Economic viability:** **not established.** Source arithmetic shows a capital outlay of
  83,232,000¢ or a rent bill of ~2.9–3.2M¢/yr on 120 acres against 220 bu/ac corn ceiling and the
  catalog price series; the 365-day horizon cannot both acquire via the day-250 auction and harvest
  a spring crop. One seed and generic reference profitability do not establish entity profitability.

## Status

**Partially functional in source; not runtime-probed.** The loop is technically coherent and
deterministic by construction, but the auction-timing economics and the two acquisition/liability
defects mean a 365-day agent cannot complete the advertised end-to-end irrigated-120 cycle without
bypassing the auction. Verdict: **Partially functional**.
