# Stage 8 — Settlement and evidence

The terminal question is whether moisture-driven value lands in cash, receivables, NAV or buyer standing. Shrink bushels, drying cents, grade haircuts, dockages, receivables and reputation are genuinely settled on live paths; the committed mechanic scenario confirms positive cash flow. No fixed seed is profitable, published prose drifts from the artifact, and the advisory moisture helpers never reach the posted cash.

## What works

- `sellSpotLot` executes the shrink- and fee-adjusted price and decrements the same lot (`src/farmbench/tools/registry/markets-tool-sell-spot.ts:468-489`); `recordSaleReputation` updates elevator standing (`:491-493`). [[lat.md/events-markets#Markets and prices]]
- `settle_elevator` posts dockage adjustments to the ledger and recomputes `finance.cashCents` (`src/farmbench/tools/registry/logistics.ts:1184-1200`); forward/deferred settlement uses the same elevator helpers (`src/farmbench/engine/marketing-contracts.ts:1000-1027`).
- `docs/reference/scripted-year-baseline.json` records `grade_moisture_settlement` `outcome: completed` with positive target cash flow and `profitCents: -6309`; full-year seeds −470,673 / +883,993 / +1,511,275 with `profitable:false/true/true`.

## What is broken or missing for an AI agent

- **F-07 — no profitable seed / prose drift.** `README.md:3` and [[lat.md/validity-evidence#Baselines]] quote −478,835 / +945,707 / +1,469,650 instead of the artifact figures; no moisture-aware full-year driver or NAV band exists.
- **F-02 — advisory helpers:** the cash that lands is computed from buyer per-point terms and the drying fee, not from `moistureDiscountCents`/`drydownMoisture`, so a docs-following agent's expected cash is wrong even though cash itself is real.
- **F-03/F-06:** no artifact asserts that the printed ticket net equals the posted cash, and the untyped `inspect` means a defect reveal can be silently skipped.

## How to fix

- Publish a moisture-aware counterfactual with a NAV/cash band and a `ticketNetEqualsCashDelta` assertion; regenerate prose from the artifact.
- Unify the advisory projection with settlement math and type `inspect` as boolean. [[lat.md/validity#Publication gates]]

## Evidence

Source-verified: `markets-tool-sell-spot.ts:468-493`; `logistics.ts:1184-1200`; `marketing-contracts.ts:1000-1027`; `docs/reference/scripted-year-baseline.json`; `README.md:3`. Runtime seed-1 probe unavailable (EIO), see folder README.
