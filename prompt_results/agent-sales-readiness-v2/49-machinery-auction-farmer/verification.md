# Verification - machinery auction

## Fixed setup
- Seed: 42 (prompt suggests `--seed 1`; the RNG is seed-string keyed and behaves identically).
- Ruleset: current (`realism_v1` per land docs).
- Opening scenario: "standard diversified farm".
- Horizon: 365 days.

## What I verified (source-verified)
- `auctionRealisedGrossCents` inputs: condition, hours, age, seeded noise (`machinery.ts:1822-1878`).
- Reserve gate live path: `auctionMeetsReserve` → `auctionHammerWithReserve` → settle (`machinery.ts:1881-1918`, `machinery-auction.ts:215-257`).
- Settlement posts cash and removes the machine (`machinery-auction.ts:260-331`).
- Relist fee charged once (`machinery-auction.ts:445-475`).
- Three auction tools registered in phase M/A/E (`machinery-auction.ts:25-499`, `tools/registry/machinery.ts:1579`).
- Caller price keys ignored and echoed (`quote.ts:16-27,61-63`).
- Observation auctions slice and enabling tool (`observe-views.ts:978-1037`).

## What I could not verify
- Whether `availableToolsForState` exposes each auction tool in every relevant state (only phase/registration traced).
- Any 365-day economic outcome: **not re-probed** (no harness run, per brief).
- Actual cash landing over a season: source path only.

## Queries used
- `grep` for `auctionRealisedGrossCents|auctionMeetsReserve|auctionSettlement|AUCTION_RELIST_COST_CENTS` across `src/farmbench`.
- `grep` for `machineAuctions|landAuctions` in `observe.ts`/`observe-views.ts`.
- Direct reads of `machinery-auction.ts`, `machinery.ts:440-699,1680-2019,2480-2519`, `quote.ts`, `observe-views.ts:960-1037`.

## Evidence-class summary
- source-verified: all findings MA-1..MA-6.
- committed-artifact: lat docs `machinery-labor.md`, `tool-catalog.md`, `tool-plumbing.md` (used to confirm intent).
- runtime-probed: none.
- historical: none relied on.
