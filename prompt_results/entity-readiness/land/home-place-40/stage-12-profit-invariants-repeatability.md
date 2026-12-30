# Stage 12 — Profit, invariants and repeatability

**Verdict: Partially functional (source-derived; runtime not re-probed).**
The invariant hub covers land, leases, soil, history and zones, and the owned/leased accounting paths are correct. Repeatability is incomplete for the starting lease: a missed day-185 notice does nothing (stage 3) and terminating the lease blocks re-acquisition via the auction (stage 3/9). No fixed-seed 365-day dispatcher run was executed, so no profitability claim is made.

## Evidence matrix

| Gate | Evidence | Class |
|---|---|---|
| Single invariant hub | `src/farmbench/engine/state/invariants.ts:256` (`assertStateInvariants`) calls clock, ledger, scheduler, land, soil, history, zones, drainage, leases |
| Parcel/lease invariants | unique ids (`invariants.ts:1452,1475-1493`); owned parcel market value; leased parcel no mortgage (`1839-1848`); rent installments (`1625-1655`) |
| Soil/history/zone invariants | `assertSoilState` (`soil.ts:247-263`); `assertHistoryAndGradedLots` (`invariants-extra.ts:2619-2677`); zone bounds (`field-zones.ts:73-173`) |
| Year boundary | `clock.advance` rolls day 365 → next `yearIndex`; fields/soil/history/zones/parcels/leases are not reset; `advanceFinancialLifecycles` runs each Night |
| Owned vs leased NAV | `landMarketValueCents` (owned) + `contractedLeaseRentCents` (lease liability) (`scoring.ts:1623-1663`) |
| Buyout economics (source arithmetic) | `180,000 × 40 = 7,200,000` + 2% closing `144,000` = `7,344,000c`; minimum down payment at 80% LTV = `1,468,800c`; starting cash `10,000,000c` leaves `2,656,000c` | source-verified (not runtime) |
| Sale round trip (source arithmetic) | quote `7,344,000c`, 2% closing `146,880c`, net `7,197,120c`, capital loss `146,880c` in year 0 | source-verified (not runtime) |
| Rent path (source arithmetic) | opening rent `108,000c/yr` (2 × `54,000c` on days 1 and 215); catalog-based re-lease would be `900,000c/yr` | source-verified (not runtime) |
| Repeat-second-season lease | day-185 starting-lease renewal is skipped (stage 3) | source-verified |
| Re-acquire after termination | parcel remains held; bid/create lease `ALREADY_HELD` (stages 3/9) | source-verified |
| Fixed-seed dispatcher probe | not run (operator authorization absent) | not runtime-probed |

## Trace

| Step | Source |
|---|---|
| Opening | `buildStartingState` (`scenario.ts:520-850`): home_place_40 leased, F-001 with soil/zones/microclimate, rent 108,000c, cash 10,000,000c |
| Hold | rent posted days 1 and 215 by `leaseRentNight`; `get_lease_status` exposes terms; day 185 renewal for parcel-bound leases |
| Improve | `install_tile` (3,800,000c for 40 ac), soil amendments, `install_improvement` paths; drainage/Night effects; history via harvest |
| Exit/renew | `sell_land` after buyout (removes parcel), or buyout then sale; or let notice expire; day 250 `auction_home_place_rent` (blocked if parcel remains) |
| Second season | tenure/soil/history/zones persist; `assertStateInvariants` should hold; starting-lease renewal does not escalate |
| Accounting/NAV | `computeNav` / `computeDetailedNav` / `forcedLiquidationBreakdown`; land owned at `marketValueCents`, leased as `leaseRent` liability |

## Findings

- **HP-01 (High)** buyout price, **HP-02 (High)** missed notice, **HP-03 (High)** lease termination blocks re-acquisition, **HP-08 (Medium)** mortgage reconciliation: see stages 2–3 and 9. Together these break the full buy → hold → improve → sell/renew → repeat loop for the starting parcel.
- **HP-18 (Medium): repeatability is unproven.** No fixed-seed 365-day dispatcher run or second-season transition was executed, as permitted by the prompt. A source-only audit cannot establish terminal-state profit or runtime success.
