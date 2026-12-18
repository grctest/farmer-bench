# Stage 12 — Profit, invariants and repeatability (`home_place_40`)

Verdict: technical **Partially functional**, economic **Not verifiable**. No fixed-seed 365-day run was authorized, so no profitability claim is made. Evidence: **source-verified** reasoning (seed 1, standard opening, 365 days) and **historical** arithmetic from the prior reports where marked.

## Fixed-seed ownership reconciliation (source arithmetic, not runtime)

All figures in cents. Opening cash 10,000,000.

| Step | Cash effect | NAV effect (holding basis) | Source |
|---|---|---|---|
| Opening (leased) | — | 40 acres leased: land bucket 0; `contractedLeaseRentCents` = 108,000 liability (two unpaid installments on day 1); soil quality ~neutral (N/P/K at references, stone/compaction write-downs apply) | `scenario.ts#buildStartingState`, `scoring.ts#computeNav` |
| Rent, days 1 and 215 | −54,000 each | liability falls as installments settle; total cash rent −108,000 | `obligations-night.ts#leaseRentNight` |
| Buyout, day 1 (cash) | −7,344,000 | +7,344,000 land, rent liability removed | `leases.ts` (`buy_land`), `scoring.ts#landMarketValueCents` |
| Tile, 40 acres | −3,800,000 | **0** (see HP40-15: drainage is a ledger `structures` debit but no NAV asset) | `field-work.ts#fieldWorkToolEntries`, `scoring.ts#collectRawSums` |
| Sale, same year | +7,197,120 | −7,344,000 land | `leases.ts` (`sell_land`) |
| Net of buy/tile/sell in year 0 | ≈ −3,946,880 | ≈ −3,800,000 | arithmetic above |

Rent-only alternative: 108,000¢/yr is 2,700¢/acre, 12% of the catalog 22,500¢/acre and far below the Story County band 24,500–33,000¢/acre. The lease is the cheapest land in the model and flatters any profitability comparison (HP40-06).

## Evidence matrix

| Gate | Tool/schema | Registration/availability | Handler | Engine mutation | Night/scheduler | Persisted state/invariants | Observation | Ledger/NAV | Exact symbol | Evidence |
|---|---|---|---|---|---|---|---|---|---|---|
| Settled | invariants | `assertStateInvariants` at opening, every Night close and snapshot read | invariant hub | none (assert-only) | `facade.ts#endPhase` on night (or `validateAlways`) | unique ids (12 collections), non-negative safe integers, ledger cash = `finance.cashCents`, term loans = ledger, lease rent obligations, land tenure/mortgage, drainage bounds, zone/history bounds | failures name one subsystem | rejects contradictory NAV/ledger state | `src/farmbench/engine/state/invariants.ts#assertStateInvariants`, `#assertLand`, `#assertLeaseRentObligations` | source-verified |
| Durable | season rollover | clock day 365 → next yearIndex | `advancePhase` | history keeps the last four seasons; zone histories keep four; soil and tenure persist; tile condition decays 0.015/yr; lease persists (no renewal for the starting lease) | Night passes repeat installments days 1/215 | `harvestSummaries` keeps four crop years | year recap | second-season rent identical | `src/farmbench/core/calendar.ts#DAYS_PER_CROP_YEAR`, `field-history.ts#withFieldHistory` | source-verified |
| Repeatable | second cycle | same tools | same handlers | rotation penalty now sees season 1 history; continuous-corn ceiling engages on a second corn | same Night passes | bounded stores cannot overflow within four seasons | rotation advisory now has history | prices change from season 2 | `field-history.ts#rotationAcceptance` | source-verified |
| Guard | failure paths | refused actions are non-destructive | `sell_land` refusals, `bid_on_land_auction` refusals, `buy_land` `ALREADY_HELD`, `INSUFFICIENT_FUNDS` | no partial ledger write observed in source (each refusal returns the input state) | — | invariants hold on the unchanged state | rejection carries an enabling tool | no posting | `leases.ts#leasesToolEntries`, `land-auctions.ts#landAuctionsToolEntries` | source-verified |

## What the invariants do not catch

- A terminated lease with a still-farmable parcel and field is a valid state (`assertLand` checks only owned market value and leased mortgage). See HP40-01.
- A stale `mortgageBalanceCents` after loan repayment is a valid state (`assertLand` never compares it with `finance.termLoans`). See HP40-04.

## Findings

- **HP40-01 (Critical)** Rent escape by terminating the lease while keeping the land.
- **HP40-04 (High)** Stale parcel mortgage liability.
- **HP40-06 (Medium)** Undisclosed 12% starting rent.
- **HP40-15 (Medium)** Tile capital is booked to the ledger but never valued in NAV.

## Answer to the prompt's question

Technical support: the parcel's loop (identity, lease, rent settlement, soil/history/zones, drainage, buy/sell/NAV) is mostly implemented, but the lease-exit and mortgage-reconciliation defects mean it is not end-to-end sound. Economic viability: **not verifiable** from source; the catalog is `estimate`/`low` provenance and no fixed-seed run was authorized. One seed or the scripted reference would not establish entity profitability in any case.
