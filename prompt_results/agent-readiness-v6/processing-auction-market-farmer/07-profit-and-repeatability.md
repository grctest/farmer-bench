# Stage 7 — Profit and repeatability

**Stage verdict: Source-supported, not runtime-verified.** The code path can support two outlet cycles inside a 365-day season, but no fixed-seed dispatcher probe was authorised, so persona profitability and terminal-state completion are **not claimed**.

## Technical support for a second cycle

- Herd acquisition: `buy_livestock` (`livestockToolEntries`) buys a herd in `M/A/E` and seeds a purchase movement (which starts the 6-day arrival standstill) plus starter feed/water.
- First exit: within the same season a herd reaches sale readiness after `ARRIVAL_STANDSTILL_DAYS = 6` days (or immediately for native herds), withdrawal expiry, and certificate presence; auction can sell early (`allowImmatureLiveSale: true`), while processor delivery respects broiler maturity (`BROILER_MIN_MARKET_DAYS = 49`, 90% market weight).
- Second cycle: `buy_livestock` again after the first exit, then repeat `send_to_processing` or `manage_livestock action=auction`. Nothing in the outlet path caps sales per year, and slot capacity is derived from current herd head, so a sold-out herd releases capacity back to the new herd. Evidence: **source-verified**.
- Terminal state: `end_day`/`end_phase` are dispatcher-owned (`clockToolEntries`), so the horizon is reachable independent of this outlet slice. No harness fault was found in the traced handlers (all failure returns are ordinary result codes, not throws).

## Economics (source-derived, not a probe)

Source-verified mechanics that move net cash:

- **Auction**: base = catalog meat price × live weight × 0.74 × condition/genetics, welfare-adjusted; fees = 200 bps commission (175 repeat) + 150 c/head yardage; shrink 2.5%; transport multiplier; reserve 85% of base. Cash is immediate.
- **Processor**: carcass-lot `livestockProductLotAmounts` for feedlot/swine/broiler (dressing share × state grade), `spent-hens` per head for layers, state cull quote for beef/dairy; welfare/transport multipliers; processor standing price multiplier; certification premium; 5% late-sale haircut; 14-day-lagged receivable collected at Night (reduced by transport mortality, written off as `missedPickupCents`).
- **Wrong routing**: the layer path pays `spent-hens` and never cull-cow value; an `AUCTION_UNSOLD` or `NO_DELIVERY_SLOT` refusal leaves state untouched, costing only the opportunity.
- **Missed pickups**: `missedPickupCents` becomes a once-keyed `losses` write-off at Night, reducing NAV relative to a collected receivable.
- **Blocked sales**: gate refusals cost time (standstill/withdrawal/quarantine clocks) but do not destroy stock; the enabling tool guidance names the cure.
- **Capacity defect (PA-01)**: a future-day `send_to_processing` booking consumes today's capacity, which can cause a same-day second sale to receive `NO_DELIVERY_SLOT`; the future day itself is unprotected.

No claim is made that any seed is profitable: both the generic reference year and a fixed-seed persona run would be required to establish that, and neither was executed in this pass (no `bun test`, no live provider).

## Evidence-gap statement

| Claim | Evidence class |
|---|---|
| Paths are wired and can run a second cycle | source-verified |
| Persona is profitable on any seed | **not verified** — no probe |
| 365-day terminal state reached without harness fault | **not verified** — no probe |
| Wrong-routing/missed-pickup cash deltas can be simulated | **not verified** — source arithmetic only |

## Post-remediation (2026-12-31)

The PA-01 capacity defect described above is fixed: future pickup-day slots are
reserved per day, the same ledger is shared by every processor outlet, and
`manage_pickup` reschedules/cancels move or release the booking. Technical
support is verified by focused `bun test` regressions; the 365-day persona
probe and profitability claim remain unverified (no dispatcher probe run).
