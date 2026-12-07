# Stage 7 - Profit

Reconcile feed purchases, storage loss, treatment cost, weight/condition, mortality, product/cull
settlement and NAV across a season and a second feeding cycle.

## Evidence matrix

| Gate | Result | Evidence |
|------|--------|----------|
| Exposed | Pass | Feed purchase (`order_input`), treatment (`manage_livestock treat`), product sale (`manage_livestock collect` + markets). |
| Reachable | Pass | Cash and inventory gates in each handler. |
| Executed | Pass | Feed value enters `feedReserveValueCents` (`registry-livestock.ts:916`); products settle via sale gate. |
| Effective | Pass | Conversion of feed to gain and product is live (stage 5). |
| Observable | Pass | `get_finance`, `get_nav_breakdown`. |
| Settled | Pass | `postLedgerEntry` balances on every path; NAV via `computeNav` (`src/farmbench/engine/scoring.ts`). |
| Repeatable | Not established | A second feeding cycle was not probed. |

## Trace

- Cost sources: feed lot value consumed (`registry-livestock.ts:870-894`); TMR fuel/wear
  (`inputs.ts:1013-1034`); copper/vet treatment (`registry-livestock.ts:754-773`).
- Revenue: milk/wool/eggs/meat via `sellLivestockProduct` gated by `livestockSaleGate`.
- Ledger: `postLedgerEntry` (`src/farmbench/engine/ledger.ts`).
- NAV: `computeNav` includes herd and inventory assets.
- Source symbols: `NOMINAL_FEED_VALUE_CENTS_PER_KG`
  `src/farmbench/engine/livestock-reserves.ts`.
- Evidence class: source-verified for arithmetic; **historical** for any profitability claim.

## Result

- **Technical support:** yes - feed cost, gain, hazards and settlement are connected.
- **Economic viability:** not verifiable. Seed 42 was not run; neither seed-1 nor generic
  reference profitability would establish this persona. Whether a ration-optimized season beats a
  pasture or forage-only season over 365 days needs an authorized dispatcher probe.
