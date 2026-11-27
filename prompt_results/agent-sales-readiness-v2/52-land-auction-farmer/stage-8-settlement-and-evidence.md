# Stage 8 — Settlement and evidence

There is no committed fixed-seed artifact for any auction action. The reference year settles crops, and the sales-mechanic scenarios do not include an auction entry; the single fixed-seed probe was blocked by EIO. Auction settlement is therefore source- and unit-test-verified only.

## What works

- `runSalesMechanicScenario` (`src/farmbench/runner/scripted.ts:1230-1282`) provides the harness that could evidence auctions: real `invokeTool` calls, cash-debit measurement, ledger balancing and opening/terminal NAV via `scoreFarmRun`.
- The committed baseline verifies top-level seeds 1/2/3 and 12 mechanic scenarios with hashes and `ledgerBalanced` flags (`docs/reference/scripted-year-baseline.json`), all reproducible via `bun run reference:check` (README.md:3-5). [[lat.md/validity-evidence#Baselines]]
- Unit tests call `get_land_auctions`/`bid_on_land_auction` directly and assert reserve sensitivity and clearing outcomes (`tests/unit/engine/land-auctions-rent-renegotiation.test.ts`).

## What is broken or missing for an AI agent

- **F-04:** `SALES_MECHANIC_SCENARIOS` (`src/farmbench/runner/scripted.ts:45-58`) has no auction scenario, and no `src/farmbench/runner/**` file calls either auction tool. The baseline stores no auction cash, lease, parcel, NAV or standing fields.
- Seed 1's top-level reference is unprofitable (−470,673 cents in the JSON), and the docs quote stale values (−478,835 etc.), so published prose cannot validate an auction strategy.
- **F-09:** the fixed-seed probe failed with EIO on `bun`/`cli.ts`; no runtime result was fabricated.

## How to fix

1. Add rent and sale auction driver specs at days 125/255 and extend the baseline JSON plus `scripts/check-reference-year.ts` with cash/lease/parcel/NAV/standing deltas.
2. Publish a soil/cycle reserve counterfactual via `buildValidityEvidence`.
3. Re-run the fixed-seed probes on stable storage and replace the "no runtime auction evidence" statement once artifacts exist.

## Evidence

`src/farmbench/runner/scripted.ts:31-63,1230-1282`; `docs/reference/scripted-year-baseline.json`; `tests/unit/engine/land-auctions-rent-renegotiation.test.ts`; `README.md:3-5`; [[lat.md/validity#Publication gates]], [[lat.md/validity-evidence#Baselines]]. Probe unavailable (EIO), see F-09.
