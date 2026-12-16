# Stage 1 — Orientation

Question: does the agent see which assets are pledged and their lien status?

## What works

- `get_lender_status` (`src/farmbench/tools/registry/finance.ts#financeToolEntries`) reports the borrowing base, covenant tests and package status; `lienSaleStatusForLot` publishes `pledged`, `payoffReady`, `releaseRequired`, `saleBlocked`, `code` and the enabling tool for a named lot (`src/farmbench/engine/lender.ts` lines 881–905) (source-verified).
- Pledge, payoff and release markers are persisted as `programsState.applications` strings with typed prefixes (`COLLATERAL_PLEDGE_PREFIX`, `LIEN_PAYOFF_PREFIX`, `LIEN_RELEASE_PREFIX`) and are therefore visible in state/readouts.

## What is broken or missing

- There is no single pledged-asset list in the observation; the agent must query per lot or read lender status. Minor.

## Evidence

- Source-verified: `lender.ts` lines 560–600, 881–905.
